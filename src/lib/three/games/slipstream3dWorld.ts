/**
 * Slipstream's 3D world (Sports, Dec 2026; display only, never read by the sim): Joe's signed-off gallery (#725, round
 * 3: docs/mockups/slipstream-gallery/src/slipstreamScene.js and slipstreamDress.js) ported to the app, the track laid
 * out from slipstreamView.ts (the same oval the 2D view and the bots use).
 *
 * The hall at night: varnished boards with the black, red and blue lines and the blue band; the dark resin infield
 * with the team pods, coaches, riders on rollers and the big screen; the ad boards along the fence and the rail; the
 * stands (near rows of real figures with flags, phone lights higher up, painted crowds behind), the wall's lamps, the
 * roof with its trusses, banners and rows of lights; the hanging four-sided scoreboard; the finish under its gantry
 * with the bell and the lap board. The riders: the five rivals in their teams' kits (ROSSO, AZUR, VERDE, NOVA, BLANC)
 * and Captain Joulz (black suit, gold rim light, gold helmet and glowing visor, gold cape, three-spoke front wheel and
 * a disc with his bolt), the gallery's jointed figure on its bike, posed from the pedals' angle.
 *
 * Sizes that match the sim's bounds come from slipstream3dLayout.ts (the slipstream wedges, the chevrons, the ring).
 * Canvas textures are made only where a document exists (a check in Bun builds the same geometry without them).
 */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { SV_BAND, SV_LAP, SV_TRACK_E, lineAt } from "@/lib/arcade/slipstreamView";
import type { PropSet } from "../loader";
import { SS3D, ss3dChevronBands, ss3dFrame, ss3dP, SS3D_EXITS } from "./slipstream3dLayout";

/* ================================ Helpers ================================ */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** A track point in the scene as a Vector3. */
export const TP = (s: number, e: number, up = 0): Vector3 => {
  const [x, y, z] = ss3dP(s, e, up);
  return new Vector3(x, y, z);
};
const LAP = SV_LAP;
const TRACK_E = SV_TRACK_E;
const BAND = SV_BAND;

/** Deterministic random (the gallery's), so every frame and every phone draws the same hall. */
export function rng(seed = 1): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hasDom = (): boolean => typeof document !== "undefined";

/** A canvas texture (null with no document: a check builds the geometry only). */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { repeat?: [number, number]; aniso?: number } = {}): Texture | null {
  if (!hasDom()) return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  draw(g, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = opts.aniso ?? 8;
  if (opts.repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

/** A canvas the view redraws (a screen, a board): its texture, or null with no document. */
function liveCanvas(w: number, h: number): { tex: Texture | null; g: CanvasRenderingContext2D | null } {
  if (!hasDom()) return { tex: null, g: null };
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return { tex: t, g: c.getContext("2d") };
}

const FONT = "Archivo, system-ui, sans-serif";

function radialTex(inner: string, outer: string): Texture | null {
  return canvasTex(128, 128, (g) => {
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, inner);
    rg.addColorStop(1, outer);
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
  });
}

let glowT: Texture | null | undefined;
/** The lamps' glow (additive sprites: the gallery's bloom on the lamps, approximated without a composer). */
function glowTex(): Texture | null {
  if (glowT !== undefined) return glowT;
  glowT = canvasTex(64, 64, (g) => {
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.25, "rgba(255,244,220,0.6)");
    rg.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
  });
  return glowT;
}

function glowSprite(colour: number, scale: number, opacity = 1, fog = false): Sprite {
  const sp = new Sprite(new SpriteMaterial({ map: glowTex(), color: colour, transparent: true, depthWrite: false, blending: AdditiveBlending, fog, opacity }));
  sp.scale.setScalar(scale);
  return sp;
}

/** The gold rim light (as Downhill's Captain): a fresnel edge glow, so he reads against the boards and the pack. */
function rimLight<M extends Material>(mat: M, hex: number, strength: number): M {
  const c = new Color(hex);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms["uRim"] = { value: new Vector3(c.r, c.g, c.b).multiplyScalar(strength) };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <opaque_fragment>",
        "{ float fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0); outgoingLight += uRim * fr; }\n#include <opaque_fragment>",
      );
  };
  return mat;
}

/** Beyond the fence: `out` metres outward from the fence's top, `up` metres above it (the gallery's hallPoint). */
export function hallPoint(s: number, out: number, up: number): Vector3 {
  const f = TP(s, TRACK_E, 1.1);
  const l = lineAt(s);
  return new Vector3(f.x + Math.sin(l.h) * out, f.y + up, f.z + Math.cos(l.h) * out);
}

/** A strip round the lap: `cols(s)` gives the points across at each station; uv u along (÷ uScale), v across. */
export function lapStrip(s0: number, s1: number, step: number, cols: (s: number) => Vector3[], mat: Material | Material[], uScale = 1): Mesh {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let n = 0;
  let rows = 0;
  for (let s = s0; s <= s1 + 1e-6; s += step) {
    const pts = cols(s);
    n = pts.length;
    pts.forEach((p, j) => {
      pos.push(p.x, p.y, p.z);
      uv.push((s - s0) / uScale, j / (n - 1));
    });
    rows++;
  }
  for (let r = 0; r < rows - 1; r++)
    for (let j = 0; j < n - 1; j++) {
      const a = r * n + j;
      const b = a + n;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

/* ================================ Particles ================================ */

export interface Particles extends Points {
  setP(i: number, x: number, y: number, z: number, size: number, alpha: number): void;
  tint(i: number, hex: number): void;
  commit(): void;
  setScale(px: number): void;
}

let softDot: Texture | null | undefined;
function softDotTex(): Texture | null {
  if (softDot !== undefined) return softDot;
  softDot = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  return softDot;
}

function particles(count: number, colour: number, opacity: number, additive = false): Particles {
  const geo = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const al = new Float32Array(count);
  geo.setAttribute("alpha", new BufferAttribute(al, 1));
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("color", new BufferAttribute(col, 3));
  geo.setAttribute("size", new BufferAttribute(sz, 1));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
    uniforms: { map: { value: softDotTex() }, opacity: { value: opacity }, scale: { value: 800 } },
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
      uniform float scale;
      void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.0);
      gl_PointSize = min(size * scale * 0.5 / -mv.z, scale * 0.18); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a*opacity*vA); }`,
  });
  const pts = new Points(geo, mat) as unknown as Particles;
  pts.frustumCulled = false;
  const base = new Color(colour);
  for (let i = 0; i < count; i++) col.set([base.r, base.g, base.b], i * 3);
  const c = new Color();
  pts.setP = (i, x, y, z, size, alpha) => {
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    sz[i] = size;
    al[i] = alpha;
  };
  pts.tint = (i, hex) => {
    c.setHex(hex);
    col.set([c.r, c.g, c.b], i * 3);
  };
  pts.commit = () => {
    for (const k of ["position", "size", "alpha", "color"]) geo.attributes[k]!.needsUpdate = true;
  };
  pts.setScale = (px) => {
    mat.uniforms["scale"]!.value = px;
  };
  return pts;
}

/* ================================ The hall ================================ */

const E_COLS = [-BAND, -0.001, 0.12, 0.2, 0.5, 0.82, 0.9, 1.5, 2.4, 3.3, 4.6, 4.68, 5.5, 6.3, TRACK_E];

/** The boards: planks along the track, the lines across (black, the red sprinters', the mid-lane dashes, blue). */
function trackTex(lite: boolean): Texture | null {
  const W = lite ? 1024 : 2048;
  const H = lite ? 512 : 1024;
  const k = W / 2048;
  const eToU = (e: number) => ((e + BAND) / (TRACK_E + BAND)) * W;
  return canvasTex(
    W,
    H,
    (g) => {
      const Rn = rng(41);
      g.fillStyle = "#c08a50";
      g.fillRect(0, 0, W, H);
      for (let e = 0; e < TRACK_E; e += 0.05) {
        const x0 = eToU(e);
        const x1 = eToU(e + 0.05);
        let y = -Rn() * H;
        while (y < H) {
          const len = (120 + Rn() * 260) * k;
          const r = Rn();
          g.fillStyle = r < 0.5 ? `rgb(${201 - r * 30},${146 - r * 24},${88 - r * 16})` : `rgb(${185 + (r - 0.5) * 30},${129 + (r - 0.5) * 24},${73 + (r - 0.5) * 18})`;
          g.fillRect(x0, y, x1 - x0, len);
          g.fillStyle = "rgba(60,30,10,0.35)";
          g.fillRect(x0, y, x1 - x0, 1.5);
          y += len;
        }
        g.fillStyle = "rgba(70,40,15,0.28)";
        g.fillRect(x1 - 0.8, 0, 0.8, H);
      }
      for (let i = 0; i < 2400 * k; i++) {
        g.fillStyle = `rgba(90,50,20,${0.05 + Rn() * 0.08})`;
        g.fillRect(eToU(Rn() * TRACK_E), Rn() * H, 1.2, (12 + Rn() * 60) * k);
      }
      g.fillStyle = "#2e7bc4";
      g.fillRect(0, 0, eToU(0), H);
      g.fillStyle = "rgba(255,255,255,0.08)";
      for (let i = 0; i < 300; i++) g.fillRect(Rn() * eToU(0), Rn() * H, 2, 2);
      const band = (e0: number, e1: number, c: string) => {
        g.fillStyle = c;
        g.fillRect(eToU(e0), 0, eToU(e1) - eToU(e0), H);
      };
      band(0.12, 0.2, "#151515");
      band(0.82, 0.9, "#d8283c");
      band(4.6, 4.68, "#2f6bff");
      const mid = SS3D.splitE;
      g.fillStyle = "rgba(245,245,247,0.85)";
      for (let y = 0; y < H; y += 128 * k) g.fillRect(eToU(mid - 0.04), y, eToU(mid + 0.04) - eToU(mid - 0.04), 64 * k);
      const lg = g.createLinearGradient(eToU(0), 0, W, 0);
      lg.addColorStop(0, "rgba(40,18,4,0.22)");
      lg.addColorStop(0.35, "rgba(40,18,4,0.06)");
      lg.addColorStop(0.75, "rgba(255,226,170,0.07)");
      lg.addColorStop(1, "rgba(30,14,4,0.18)");
      g.fillStyle = lg;
      g.fillRect(eToU(0), 0, W - eToU(0), H);
    },
    { aniso: 16 },
  );
}

function boardsTex(): Texture | null {
  const cols = ["#F2C75C", "#3FD7F2", "#F5F5F7", "#E8374A", "#2F6BFF"];
  const words = ["JOULZ", "SLIPSTREAM", "RIDE THE DRAFT", "JOULZ", "JUMP AT 200"];
  return canvasTex(2048, 64, (g, w, h) => {
    const seg = w / 5;
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[i]!;
      g.fillRect(i * seg, 0, seg, h);
      g.fillStyle = cols[i] === "#F5F5F7" || cols[i] === "#F2C75C" || cols[i] === "#3FD7F2" ? "#0b1020" : "#ffffff";
      g.font = `900 40px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(words[i]!, i * seg + seg / 2, h / 2 + 2);
    }
  });
}

/** A painted crowd for the upper stands (the gallery's crowdTex, warm hall: no scarves), at half its resolution. */
function crowdTex(seed: number, widthM: number, slopeM: number, team: readonly string[]): Texture | null {
  const R = rng(seed);
  const pick = <T>(a: readonly T[]): T => a[Math.floor(R() * a.length)]!;
  const cols = Math.round(widthM / 0.55);
  const rows = Math.round(slopeM / 0.78);
  const W = Math.min(2048, cols * 15);
  const sw = W / cols;
  const rh = Math.round(sw * 1.6);
  const H = Math.min(1024, rows * rh);
  const skins = ["#f3cfb3", "#eab894", "#d49a74", "#b57a55", "#8a5638", "#5e3a26"];
  const hairs = ["#1c1410", "#3a2516", "#6b4a2b", "#b88a4a", "#d9c08a", "#8a8a8a", "#a33a1e"];
  const shirts = ["#e8e8ec", "#26324f", "#4a5468", "#7a2230", "#1f6b4a", "#c8a050", "#3a3a3a", "#6a7fb0", "#b0b8c8", "#8a5a9a", "#d87a2a", "#2a8aa0"];
  return canvasTex(W, H, (g) => {
    g.fillStyle = "#141a2a";
    g.fillRect(0, 0, W, H);
    const blockOf: (string | null)[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: (string | null)[] = [];
      let c = 0;
      while (c < cols) {
        const len = 4 + Math.floor(R() * 14);
        const col = R() < 0.45 ? pick(team) : null;
        for (let i = 0; i < len && c < cols; i++, c++) row.push(col);
      }
      blockOf.push(row);
    }
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      g.fillStyle = r % 2 ? "#1b2338" : "#1e2740";
      g.fillRect(0, y0 + rh * 0.78, W, rh * 0.22);
      for (let c = 0; c < cols; c++) {
        const x = c * sw + (R() - 0.5) * sw * 0.18;
        const cx = x + sw / 2;
        g.fillStyle = "#24477a";
        g.fillRect(x + sw * 0.1, y0 + rh * 0.52, sw * 0.8, rh * 0.3);
        if (R() < 0.06) continue;
        const tall = 0.9 + R() * 0.2;
        const standing = R() < 0.12;
        const top = y0 + rh * (standing ? 0.12 : 0.3) * (2 - tall);
        const block = blockOf[r]![c] ?? null;
        const shirt = block && R() < 0.85 ? block : pick(shirts);
        g.fillStyle = shirt;
        const bw = sw * (0.62 + R() * 0.16);
        g.beginPath();
        g.roundRect(cx - bw / 2, top + rh * 0.22, bw, rh * 0.62, sw * 0.18);
        g.fill();
        if (R() < 0.1) {
          g.fillRect(cx - bw / 2 - sw * 0.04, top - rh * 0.12, sw * 0.12, rh * 0.38);
          g.fillRect(cx + bw / 2 - sw * 0.08, top - rh * 0.12, sw * 0.12, rh * 0.38);
        }
        const hr = sw * (0.17 + R() * 0.04);
        g.fillStyle = pick(skins);
        g.beginPath();
        g.arc(cx + (R() - 0.5) * sw * 0.08, top + rh * 0.12, hr, 0, Math.PI * 2);
        g.fill();
        const hat = R();
        g.fillStyle = hat < 0.1 ? block || pick(shirts) : pick(hairs);
        g.beginPath();
        g.arc(cx, top + rh * 0.12 - hr * 0.25, hr * (hat < 0.28 ? 1.05 : 0.98), Math.PI, 0);
        g.fill();
        if (R() < 0.04) {
          g.fillStyle = "#e8f4ff";
          g.fillRect(cx + bw * 0.3, top - rh * 0.04, sw * 0.16, rh * 0.14);
        }
      }
    }
    const lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, "rgba(0,0,0,.35)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);
  });
}

export interface ScoreLine {
  text: string;
  size: number;
  colour?: string;
}

export interface Velodrome {
  lamps: Sprite[];
  roofLamps: Sprite[];
  /** Redraws the hanging scoreboard's four screens (only when the lines change). */
  setBoard(lines: readonly ScoreLine[], accent?: string, bg?: string): void;
  /** The key light follows a point (its shadows near the camera). */
  follow(p: Vector3): void;
  hemi: HemisphereLight;
  key: DirectionalLight;
  fog: Fog;
}

/** The hall: track, infield, fence boards, stands, the wall's lamps, the roof's light rows and the hanging scoreboard. */
export function buildVelodrome(scene: Scene, lite: boolean): Velodrome {
  scene.background = new Color(0x04060c);
  const fog = new Fog(0x070b18, 60, 170);
  scene.fog = fog;

  // The track (varnished boards: a clear coat that mirrors the roof's lights; the light tier keeps the wood matt).
  const ttex = trackTex(lite);
  if (ttex) {
    ttex.wrapS = ClampToEdgeWrapping;
    ttex.wrapT = RepeatWrapping;
  }
  const trackMat = lite
    ? new MeshStandardMaterial({ map: ttex, color: ttex ? 0xffffff : 0xc08a50, roughness: 0.6 })
    : new MeshPhysicalMaterial({ map: ttex, color: ttex ? 0xffffff : 0xc08a50, roughness: 0.55, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.25 });
  const track = lapStrip(0, LAP, 0.5, (s) => E_COLS.map((e) => TP(s, e)), trackMat, 8);
  {
    const uv = track.geometry.attributes["uv"]!;
    for (let i = 0; i < uv.count; i++) {
      const along = uv.getX(i);
      const j = uv.getY(i);
      const e = E_COLS[Math.round(j * (E_COLS.length - 1))]!;
      uv.setXY(i, (e + BAND) / (TRACK_E + BAND), along);
    }
  }
  scene.add(track);
  // The black, red and blue lines as their own strips just over the boards (sharp all the way round).
  for (const [e0, e1, col] of [[0.12, 0.2, 0x0b0b0d], [0.82, 0.9, 0xe0283e], [4.6, 4.68, 0x2f6bff]] as const) {
    const mat = lite
      ? new MeshStandardMaterial({ color: col, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
      : new MeshPhysicalMaterial({ color: col, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.07, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    scene.add(lapStrip(0, LAP, 0.5, (s) => [TP(s, e0, 0.004), TP(s, e1, 0.004)], mat));
  }
  // The mid-lane dashes (the lanes' split, the sim's lat 128), drawn as their own strips too.
  {
    const dashMat = new MeshBasicMaterial({ color: 0xf5f5f7, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pos: number[] = [];
    const idx: number[] = [];
    let n = 0;
    for (let s = 0; s < LAP; s += 4) {
      for (const [a, b] of [[s, s + 2]] as const) {
        const q = [TP(a, SS3D.splitE - 0.04, 0.005), TP(a, SS3D.splitE + 0.04, 0.005), TP(b, SS3D.splitE - 0.04, 0.005), TP(b, SS3D.splitE + 0.04, 0.005)];
        for (const p of q) pos.push(p.x, p.y, p.z);
        idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        n += 4;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    scene.add(new Mesh(g, dashMat));
  }

  // The infield: polished slate-blue resin, the warm-up lane, the team zones and a gold JOULZ in the middle.
  const inner: Vector2[] = [];
  for (let s = 0; s < LAP; s += 1) {
    const p = TP(s, -BAND);
    inner.push(new Vector2(p.x, -p.z));
  }
  const infieldTex = canvasTex(lite ? 512 : 1024, lite ? 1024 : 2048, (g, w, h) => {
    const X = (x: number) => ((x + 30) / 60) * w;
    const Z = (z: number) => (1 - (z + 70) / 140) * h;
    g.fillStyle = "#26304a";
    g.fillRect(0, 0, w, h);
    const Rn = rng(7);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${Rn() < 0.5 ? "255,255,255" : "8,10,20"},${Rn() * 0.05})`;
      g.fillRect(Rn() * w, Rn() * h, 3, 3);
    }
    g.strokeStyle = "rgba(150,200,255,0.55)";
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(X(-19.5), Z(42), X(19.5) - X(-19.5), Z(-42) - Z(42), X(-19.5 + 17) - X(-19.5));
    g.stroke();
    g.setLineDash([26, 22]);
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(X(-17), Z(39), X(17) - X(-17), Z(-39) - Z(39), X(-17 + 14) - X(-17));
    g.stroke();
    g.setLineDash([]);
    const cols = ["#E8374A", "#2F6BFF", "#4CC24A", "#B06CFF", "#F5F5F7", "#F2C75C"];
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 1 : -1;
      const zc = -20 + (i % 3) * 20;
      g.strokeStyle = cols[i]!;
      g.globalAlpha = 0.7;
      g.lineWidth = 5;
      g.strokeRect(X(side * 13.5 - 3.6), Z(zc + 4.2), X(7.2) - X(0), Z(-4.2) - Z(4.2));
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(X(0), Z(0));
    g.rotate(-Math.PI / 2);
    g.font = `900 ${Math.round(w * 0.225)}px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(242,199,92,0.42)";
    g.fillText("JOULZ", 0, 0);
    g.restore();
  });
  const infieldMat = lite
    ? new MeshStandardMaterial({ map: infieldTex, color: infieldTex ? 0xffffff : 0x26304a, roughness: 0.6 })
    : new MeshPhysicalMaterial({ map: infieldTex, color: infieldTex ? 0xffffff : 0x26304a, roughness: 0.6, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.9 });
  const infield = new Mesh(new ShapeGeometry(new Shape(inner)), infieldMat);
  infield.rotation.x = -Math.PI / 2;
  infield.position.y = -0.01;
  infield.receiveShadow = true;
  {
    const uv = infield.geometry.attributes["uv"]!;
    const p = infield.geometry.attributes["position"]!;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 30) / 60, (p.getY(i) + 70) / 140);
  }
  scene.add(infield);

  // The fence: the ad boards along the top of the banking, and a rail.
  const btex = boardsTex();
  if (btex) {
    btex.wrapS = RepeatWrapping;
    btex.repeat.set(-1, 1);
  }
  scene.add(lapStrip(0, LAP, 0.5, (s) => [TP(s, TRACK_E, 0), TP(s, TRACK_E, 1.1)], new MeshStandardMaterial({ map: btex, color: btex ? 0xffffff : 0xf2c75c, roughness: 0.5, emissive: 0xffffff, emissiveMap: btex, emissiveIntensity: btex ? 0.5 : 0, side: DoubleSide }), 30));
  scene.add(lapStrip(0, LAP, 0.5, (s) => [TP(s, TRACK_E, 1.1), hallPoint(s, 0.4, 0.05)], new MeshStandardMaterial({ color: 0xc9d3ea, metalness: 0.7, roughness: 0.3, side: DoubleSide })));

  // The stands: six sections round the hall, the upper stands painted crowds in the dark.
  const STAND_OUT = 16;
  const STAND_UP = 9;
  const WALL_UP = 19;
  const ctexes = [0, 1].map((i) => crowdTex(100 + i, 62, Math.hypot(STAND_OUT, STAND_UP), ["#f2c75c", "#2f6bff", "#e8374a"]));
  for (let i = 0; i < 6; i++) {
    const s0 = (i * LAP) / 6;
    const s1 = ((i + 1) * LAP) / 6;
    const ctex = ctexes[i % 2] ?? null;
    const mat = new MeshStandardMaterial({ map: ctex, color: 0x8a93aa, roughness: 0.9, emissive: 0xffffff, emissiveMap: ctex, emissiveIntensity: ctex ? 0.15 : 0, side: DoubleSide });
    const st = lapStrip(s0, s1, 1, (s) => [hallPoint(s, 0.6, 0), hallPoint(s, STAND_OUT, STAND_UP)], mat, s1 - s0);
    const uv = st.geometry.attributes["uv"]!;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), 1 - uv.getY(k));
    scene.add(st);
  }
  scene.add(lapStrip(0, LAP, 2, (s) => [hallPoint(s, STAND_OUT, STAND_UP), hallPoint(s, STAND_OUT + 3, WALL_UP)], new MeshStandardMaterial({ color: 0x0e1424, roughness: 0.8, side: DoubleSide })));
  const lamps: Sprite[] = [];
  for (let s = 0; s < LAP; s += 8) {
    const sp = glowSprite(0xfff2d8, 4);
    sp.position.copy(hallPoint(s, STAND_OUT + 1.6, WALL_UP - 3));
    scene.add(sp);
    lamps.push(sp);
  }
  // The roof: a dark ceiling with trusses, team banners and rows of lights over the track (one-sided, as the gallery:
  // the reveal looks down through it).
  const roof = new Mesh(new PlaneGeometry(200, 260), new MeshBasicMaterial({ color: 0x0a0f1e, fog: false }));
  roof.rotation.x = Math.PI / 2;
  roof.position.y = 30;
  scene.add(roof);
  const truss = new MeshBasicMaterial({ color: 0x1a2440, fog: false });
  const trussG = new BoxGeometry(170, 0.6, 0.6);
  for (let z = -110; z <= 110; z += 14) {
    const b = new Mesh(trussG, truss);
    b.position.set(0, 28.5, z);
    scene.add(b);
  }
  const banCols = [0xe8374a, 0x2f6bff, 0x4cc24a, 0xb06cff, 0xf2c75c, 0x3fd7f2];
  const banG = new PlaneGeometry(2.2, 6);
  for (let i = 0; i < 18; i++) {
    const m = new MeshBasicMaterial({ color: banCols[i % 6]!, side: DoubleSide, fog: false });
    m.color.multiplyScalar(0.75);
    const b = new Mesh(banG, m);
    b.position.set(-15 + (i % 6) * 6, 24.5, -56 + Math.floor(i / 6) * 56 + (i % 2) * 6);
    scene.add(b);
  }
  const roofLamps: Sprite[] = [];
  for (let z = -98; z <= 98; z += 14)
    for (let x = -42; x <= 42; x += 12) {
      const sp = glowSprite(0xfff6e6, 1.6, 0.8);
      sp.position.set(x, 28, z);
      scene.add(sp);
      roofLamps.push(sp);
    }

  // The hanging scoreboard over the infield: four screens.
  const screen = liveCanvas(512, 288);
  const board = new Group();
  board.add(new Mesh(new BoxGeometry(12, 6.8, 12), new MeshStandardMaterial({ color: 0x0b1020, roughness: 0.6 })));
  const screenMat = new MeshBasicMaterial({ map: screen.tex, color: screen.tex ? 0xffffff : 0x10162a, fog: false });
  for (let i = 0; i < 4; i++) {
    const sc = new Mesh(new PlaneGeometry(11, 6.2), screenMat);
    sc.position.set(Math.sin((i * Math.PI) / 2) * 6.02, 0, Math.cos((i * Math.PI) / 2) * 6.02);
    sc.rotation.y = (i * Math.PI) / 2;
    board.add(sc);
  }
  board.position.set(0, 19, 0);
  scene.add(board);
  let boardKey = "";
  const setBoard = (lines: readonly ScoreLine[], accent = "#f2c75c", bg = "#060a18") => {
    const key = JSON.stringify([lines, accent, bg]);
    if (key === boardKey) return;
    boardKey = key;
    const g = screen.g;
    if (!g || !screen.tex) return;
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 288);
    g.strokeStyle = accent;
    g.lineWidth = 8;
    g.strokeRect(6, 6, 500, 276);
    g.textAlign = "center";
    g.textBaseline = "middle";
    lines.forEach((l, i) => {
      g.font = `900 ${l.size}px ${FONT}`;
      g.fillStyle = l.colour ?? "#eef2ff";
      g.fillText(l.text, 256, (288 / (lines.length + 1)) * (i + 1), 490);
    });
    screen.tex.needsUpdate = true;
  };

  // Light: a cool fill, a warm key from the roof (casting the riders' shadows near the camera).
  const hemi = new HemisphereLight(0xc8d4ff, 0x3a2614, 1.6);
  scene.add(hemi);
  const key = new DirectionalLight(0xfff1dc, 1.5);
  key.castShadow = !lite;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = -34;
  sc.right = 34;
  sc.top = 34;
  sc.bottom = -34;
  sc.near = 1;
  sc.far = 80;
  key.shadow.bias = -0.0006;
  scene.add(key, key.target);
  const follow = (p: Vector3) => {
    key.position.set(p.x + 6, p.y + 30, p.z + 8);
    key.target.position.copy(p);
  };
  return { lamps, roofLamps, setBoard, follow, hemi, key, fog };
}

/* ================================ The crowd's near rows ================================ */

function flagMesh(tex: Texture | null, colour: string, w: number, h: number, segs: number) {
  const geo = new PlaneGeometry(w, h, segs, 6);
  geo.translate(w / 2, 0, 0);
  const base = (geo.attributes["position"]!.array as Float32Array).slice();
  const m = new Mesh(geo, new MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : colour, side: DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: tex ? 0.25 : 0 }));
  const wave = (t: number, amp: number) => {
    const p = geo.attributes["position"]!.array as Float32Array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i]!;
      const k = x / w;
      p[i + 2] = Math.sin(x * 2.2 - t * 7) * amp * k + Math.sin(base[i + 1]! * 1.5 + t * 4) * 0.08 * k;
      p[i + 1] = base[i + 1]! - k * k * 0.15;
    }
    geo.attributes["position"]!.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { mesh: m, wave };
}

/** Five stepped rows of seated (some standing) figures behind the rail, flags on poles, phone lights higher up. */
export function crowdRows(scene: Scene, lite: boolean): { tick(t: number): void } {
  const ROWS = 5;
  const STEP = 1.0;
  const RISE = 0.584;
  const SEAT = 0.6;
  const concrete = new MeshStandardMaterial({ color: 0x252b3d, roughness: 0.85 });
  const nose = new MeshStandardMaterial({ color: 0x3a4566, roughness: 0.6 });
  for (let r = 0; r < ROWS; r++) {
    const o = 0.6 + r * STEP;
    const y = (r + 1) * RISE;
    scene.add(lapStrip(0, LAP, 1, (s) => [hallPoint(s, o, y), hallPoint(s, o + STEP, y)], concrete));
    scene.add(lapStrip(0, LAP, 1, (s) => [hallPoint(s, o, y - RISE), hallPoint(s, o, y)], nose));
  }
  const Rn = rng(77);
  const shirts = ["#E8374A", "#2F6BFF", "#4CC24A", "#B06CFF", "#F5F5F7", "#F2C75C", "#1c2238", "#3FD7F2", "#2a2f44", "#e8e0cf", "#7a2230", "#24407a"];
  const skins = ["#f1c7a3", "#d9a37b", "#b87a52", "#8a5634", "#5e3a22", "#c98f6a"];
  const seats: { s: number; r: number; stand: boolean }[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let s = (r % 2) * 0.3; s < LAP; s += SEAT) {
      if (s % 14 < 1.3) continue;
      if (Rn() < 0.1) continue;
      seats.push({ s: s + (Rn() - 0.5) * 0.12, r, stand: Rn() < 0.16 });
    }
  const standing = seats.filter((p) => p.stand);
  const bodies = new InstancedMesh(new CapsuleGeometry(0.19, 0.34, 4, 8), new MeshStandardMaterial({ roughness: 0.75 }), seats.length);
  const heads = new InstancedMesh(new SphereGeometry(0.12, 10, 8), new MeshStandardMaterial({ roughness: 0.7 }), seats.length);
  const arms = new InstancedMesh(new CapsuleGeometry(0.055, 0.42, 3, 6), new MeshStandardMaterial({ roughness: 0.75 }), standing.length * 2);
  const m = new Matrix4();
  const q = new Quaternion();
  const sc = new Vector3(1, 1, 1);
  const c = new Color();
  let ai = 0;
  seats.forEach((p, i) => {
    const o = 0.6 + p.r * STEP + 0.5;
    const y = (p.r + 1) * RISE + (p.stand ? 0.78 : 0.42);
    const pos = hallPoint(p.s, o, y);
    m.compose(pos, q, sc);
    bodies.setMatrixAt(i, m);
    const shirt = shirts[Math.floor(Rn() * shirts.length)]!;
    bodies.setColorAt(i, c.set(shirt));
    m.compose(pos.clone().add(new Vector3(0, 0.4, 0)), q, sc);
    heads.setMatrixAt(i, m);
    heads.setColorAt(i, c.set(skins[Math.floor(Rn() * skins.length)]!));
    if (p.stand) {
      const l = lineAt(p.s);
      const along = new Vector3(Math.cos(l.h), 0, -Math.sin(l.h));
      for (const sg of [-1, 1]) {
        const a = new Quaternion().setFromAxisAngle(along, sg * 0.35);
        m.compose(pos.clone().add(new Vector3(0, 0.52, 0)).addScaledVector(along, sg * 0.22), a, sc);
        arms.setMatrixAt(ai, m);
        arms.setColorAt(ai++, c.set(shirt));
      }
    }
  });
  for (const im of [bodies, heads, arms]) {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
  }
  // Flags: the teams' colours on poles, in the near rows and higher up.
  const sets = [["#E8374A", "#F5F5F7"], ["#2F6BFF", "#F2E14C"], ["#4CC24A", "#0B1020", "#4CC24A"], ["#B06CFF", "#3FD7F2"], ["#F2C75C", "#10131C", "#F2C75C"], ["#F5F5F7", "#E8374A", "#F5F5F7"]];
  const texes = sets.map((cols) =>
    canvasTex(96, 64, (g, w, h) =>
      cols.forEach((col, i) => {
        g.fillStyle = col;
        g.fillRect((i * w) / cols.length, 0, w / cols.length + 1, h);
      }),
    ),
  );
  const poleMat = new MeshStandardMaterial({ color: 0xcfd6e6, roughness: 0.4, metalness: 0.6 });
  const poleG = new CylinderGeometry(0.02, 0.02, 1.7, 6);
  const flags: { wave: (t: number, a: number) => void; ph: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const s = (i / 46) * LAP + Rn() * 3;
    const o = i % 3 === 0 ? 7 + Rn() * 6 : 1.4 + Math.floor(Rn() * 4) * STEP;
    const y = o > 6 ? (o - 0.6) * RISE + 0.9 : Math.ceil((o - 0.6) / STEP) * RISE + 1.0;
    const base = hallPoint(s, o, y);
    const pole = new Mesh(poleG, poleMat);
    pole.position.copy(base).add(new Vector3(0, 0.85, 0));
    scene.add(pole);
    const f = flagMesh(texes[i % texes.length] ?? null, sets[i % sets.length]![0]!, 1.1, 0.7, 10);
    f.mesh.position.copy(base).add(new Vector3(0, 1.35, 0));
    f.mesh.rotation.y = lineAt(s).h + Math.PI / 2 + (Rn() - 0.5) * 0.6;
    scene.add(f.mesh);
    flags.push({ wave: f.wave, ph: Rn() * 6 });
  }
  // Phone lights in the upper stands, each twinkling on its own beat.
  const N = lite ? 300 : 900;
  const phones = particles(N, 0xeaf4ff, 1, true);
  scene.add(phones);
  const ph = Array.from({ length: N }, () => ({ s: Rn() * LAP, o: 6.2 + Rn() * 9.4, k: Rn(), sp: 1 + Rn() * 3, big: Rn() < 0.05 }));
  const phonePos = ph.map((p) => hallPoint(p.s, p.o, (p.o - 0.6) * RISE + 1.1));
  return {
    tick(t: number) {
      if (!lite) flags.forEach(({ wave, ph: p }) => wave(t + p, 0.18));
      ph.forEach((p, i) => {
        const pos = phonePos[i]!;
        const tw = 0.35 + 0.65 * Math.sin(t * p.sp + p.k * 20) ** 2;
        phones.setP(i, pos.x, pos.y, pos.z, p.big ? 0.66 : 0.3, p.k < 0.12 ? 0 : tw);
      });
      phones.commit();
    },
  };
}

/* ================================ The riders ================================ */

/** The teams (the gallery's TEAMS): the five rivals' kits, then Captain Joulz's. */
export const TEAMS = [
  { jersey: "#E8374A", accent: "#F5F5F7", name: "ROSSO", wheel: "spokes", helmet: null },
  { jersey: "#2F6BFF", accent: "#F2E14C", name: "AZUR", wheel: "tri", helmet: null },
  { jersey: "#4CC24A", accent: "#0B1020", name: "VERDE", wheel: "spokes", helmet: null },
  { jersey: "#B06CFF", accent: "#3FD7F2", name: "NOVA", wheel: "tri", helmet: null },
  { jersey: "#F5F5F7", accent: "#E8374A", name: "BLANC", wheel: "spokes", helmet: "#E8374A" },
  { jersey: "#10131C", accent: "#F2C75C", name: "JOULZ", wheel: "tri", helmet: null },
] as const;

function boltPath(g: CanvasRenderingContext2D, w: number, h: number, cx = 0.5, cy = 0.5, s = 1): void {
  const P = (x: number, y: number): [number, number] => [w * (cx + (x - 0.5) * s), h * (cy + (y - 0.5) * s)];
  g.beginPath();
  g.moveTo(...P(0.56, 0.08));
  g.lineTo(...P(0.36, 0.56));
  g.lineTo(...P(0.5, 0.56));
  g.lineTo(...P(0.42, 0.92));
  g.lineTo(...P(0.66, 0.4));
  g.lineTo(...P(0.52, 0.4));
  g.closePath();
}

function numberTex(label: string, jersey: string): Texture | null {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = jersey;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f5f5f7";
    g.fillRect(w * 0.18, h * 0.16, w * 0.64, h * 0.68);
    g.fillStyle = "#0b1020";
    g.font = `900 96px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, w / 2, h / 2 + 4);
  });
}

function kitTex(base: string, accent: string, name: string): Texture | null {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, h * 0.26);
    for (const u of [0, 0.5, 1]) g.fillRect(w * (u - 0.05), 0, w * 0.1, h);
    g.fillStyle = "rgba(255,255,255,0.75)";
    g.fillRect(0, h * 0.26, w, h * 0.022);
    g.fillRect(0, h * 0.3, w, h * 0.012);
    if (name) {
      g.save();
      g.translate(w * 0.75, h * 0.62);
      g.rotate(Math.PI / 2);
      g.font = `900 40px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = accent;
      g.fillText(name, 0, 0);
      g.restore();
    }
  });
}

function discTex(accent: string, mark: string): Texture | null {
  return canvasTex(256, 256, (g, w, h) => {
    const rg = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    rg.addColorStop(0, "#3a3f50");
    rg.addColorStop(1, "#14171f");
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = accent;
    if (mark === "bolt") {
      boltPath(g, w, h, 0.5, 0.5, 0.5);
      g.fill();
    } else {
      g.font = `900 34px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(mark, w / 2, h / 2);
    }
  });
}

function capeTex(): Texture | null {
  return canvasTex(256, 384, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, "#c9962e");
    lg.addColorStop(1, "#7a5214");
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#10131c";
    boltPath(g, w, h, 0.5, 0.42, 0.46);
    g.fill();
    g.strokeStyle = "rgba(255,214,120,0.9)";
    g.lineWidth = 8;
    g.strokeRect(3, 3, w - 6, h - 6);
  });
}

const Y = new Vector3(0, 1, 0);
const limbGeo = new Map<string, CylinderGeometry>();
function limb(r: number, mat: Material): Mesh {
  const k = r.toFixed(4);
  let g = limbGeo.get(k);
  if (!g) {
    g = new CylinderGeometry(r, r * 0.86, 1, 10);
    g.translate(0, 0.5, 0);
    limbGeo.set(k, g);
  }
  const m = new Mesh(g, mat);
  m.castShadow = true;
  return m;
}
const tmpD = new Vector3();
function setLimb(m: Object3D, a: Vector3, b: Vector3): void {
  tmpD.copy(b).sub(a);
  const len = tmpD.length();
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(Y, tmpD.normalize());
  m.scale.set(1, len, 1);
}
function joint(r: number, mat: Material): Mesh {
  const m = new Mesh(new SphereGeometry(r, 12, 8), mat);
  m.castShadow = true;
  return m;
}
/** Two-bone reach from a to b, bending towards `bend` (a direction). */
function ik(a: Vector3, b: Vector3, l1: number, l2: number, bend: Vector3): Vector3 {
  const d = b.clone().sub(a);
  const dist = Math.min(d.length(), l1 + l2 - 1e-3);
  const u = d.normalize();
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const hgt = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = bend.clone().sub(u.clone().multiplyScalar(bend.dot(u))).normalize();
  return a.clone().add(u.multiplyScalar(x)).add(p.multiplyScalar(hgt));
}

export type RideMode = "race" | "sprint" | "up" | "win";

export interface Rider extends Group {
  /** crank (rad); mode; k (0 … 1) into the mode; t the clock (the cape); speed 0 … 1; head down 0 … 1 (a loss). */
  pose(crank: number, mode: RideMode, k: number, t: number, speed: number, headDown?: number): void;
  /** Stands him on the track at s, e (perpendicular to the boards, as at speed), with an extra lean `rock` (rad). */
  place(s: number, e: number, rock?: number): void;
  /** Every mesh of him (the check measures his drawn width). */
  parts: Mesh[];
  /** A sample of his drawn points as posed, in his own frame (the camera keeps his size on screen from these). */
  sample(): [number, number, number][];
  /** See-through (0 … 1 opaque): a rival riding between the camera and you fades so he never hides you. */
  fade(alpha: number): void;
}

interface RiderSpec {
  jersey: string;
  accent: string;
  helmet: string | null;
  name: string;
  wheel: string;
  label?: string;
  me?: boolean;
  shadows?: boolean;
}

/** A prop's geometry from the .glb, or null (then the gallery's shapes, built at run time). */
const propGeo = (props: PropSet | null, name: string) => props?.get(name)?.geometry ?? null;

/** A track rider on a track bike (the gallery's buildRider). Local frame: +x forward, +y the normal, +z right. */
export function buildRider(spec: RiderSpec, props: PropSet | null, lite: boolean): Rider {
  const me = !!spec.me;
  const g = new Group() as Rider;
  const bike = new Group();
  g.add(bike);
  const frameCol = me ? new Color(0x14182a) : new Color(spec.jersey).multiplyScalar(0.55);
  const carbon = lite ? new MeshStandardMaterial({ color: frameCol, roughness: 0.3, metalness: 0.3 }) : new MeshPhysicalMaterial({ color: frameCol, roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const trim = new MeshStandardMaterial({ color: me ? 0xf2c75c : 0xd8dde8, roughness: 0.25, metalness: 0.9 });
  const tyre = new MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.8 });
  // The disc behind: its faces carry the team's mark (his bolt).
  const rear = new Group();
  rear.position.set(-0.5, 0.34, 0);
  const dTex = discTex(me ? "#f2c75c" : spec.accent === "#0B1020" ? spec.jersey : spec.accent, me ? "bolt" : spec.name.slice(0, 5));
  const dSide = new MeshStandardMaterial({ color: 0x1a1d27, roughness: 0.3, metalness: 0.5 });
  const dFace = lite ? new MeshStandardMaterial({ map: dTex, color: dTex ? 0xffffff : 0x2a2f3e, roughness: 0.3, metalness: 0.4 }) : new MeshPhysicalMaterial({ map: dTex, color: dTex ? 0xffffff : 0x2a2f3e, roughness: 0.3, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 });
  const discG = propGeo(props, "disc");
  if (discG) rear.add(new Mesh(discG, [dSide, dFace]));
  else {
    const disc = new Mesh(new CylinderGeometry(0.33, 0.33, 0.035, 40), [dSide, dFace, dFace]);
    disc.rotation.x = Math.PI / 2;
    rear.add(disc);
  }
  const tyreG = new TorusGeometry(0.335, 0.018, 8, 48);
  rear.add(new Mesh(tyreG, tyre));
  const front = new Group();
  front.position.set(0.52, 0.34, 0);
  front.add(new Mesh(tyreG, tyre));
  front.add(new Mesh(new TorusGeometry(0.312, 0.014, 6, 48), new MeshStandardMaterial({ color: me ? 0xe0b55a : 0x9aa3b4, roughness: 0.25, metalness: 0.9 })));
  if (me || spec.wheel === "tri") {
    const bladeMat = me ? new MeshStandardMaterial({ color: 0x10131c, roughness: 0.3, metalness: 0.4 }) : carbon;
    const triG = propGeo(props, "tri");
    if (triG) front.add(new Mesh(triG, bladeMat));
    else
      for (let i = 0; i < 3; i++) {
        const geo = new BoxGeometry(0.034, 0.3, 0.024);
        geo.translate(0, 0.15, 0);
        const sp = new Mesh(geo, bladeMat);
        sp.rotation.z = (i * Math.PI * 2) / 3;
        front.add(sp);
      }
  } else {
    // 24 spokes laced to a hub a little wider than the rim, so the wheel reads as wire, not a disc.
    const pts: number[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const a2 = a + (i % 2 ? 0.22 : -0.22);
      const side = i % 2 ? 0.028 : -0.028;
      pts.push(Math.cos(a2) * 0.03, Math.sin(a2) * 0.03, side, Math.cos(a) * 0.305, Math.sin(a) * 0.305, 0);
    }
    const sg = new BufferGeometry();
    sg.setAttribute("position", new Float32BufferAttribute(pts, 3));
    front.add(new LineSegments(sg, new LineBasicMaterial({ color: 0xdfe4ee, transparent: true, opacity: 0.85 })));
  }
  const hub = new Mesh(new CylinderGeometry(0.03, 0.03, 0.07, 12), trim);
  hub.rotation.x = Math.PI / 2;
  front.add(hub);
  bike.add(rear, front);
  const BB = new Vector3(0, 0.3, 0);
  const seat = new Vector3(-0.17, 0.86, 0);
  const head = new Vector3(0.42, 0.8, 0);
  const frameG = propGeo(props, "frame");
  if (frameG) bike.add(new Mesh(frameG, carbon));
  else {
    const tube = (a: Vector3, b: Vector3, r = 0.022) => {
      const l = limb(r, carbon);
      setLimb(l, a, b);
      bike.add(l);
    };
    tube(BB, seat, 0.03);
    tube(BB, head, 0.034);
    tube(seat, head, 0.024);
    tube(BB, new Vector3(-0.5, 0.34, 0), 0.018);
    tube(seat, new Vector3(-0.5, 0.34, 0), 0.016);
    tube(head, new Vector3(0.52, 0.34, 0), 0.026);
    tube(head, new Vector3(0.5, 0.76, 0), 0.02);
  }
  const barsG = propGeo(props, "bars");
  if (barsG) bike.add(new Mesh(barsG, trim));
  else {
    const bars = limb(0.016, trim);
    setLimb(bars, new Vector3(0.52, 0.76, -0.2), new Vector3(0.52, 0.76, 0.2));
    bike.add(bars);
  }
  const saddleMat = new MeshStandardMaterial({ color: 0x101218, roughness: 0.5 });
  const saddleG = propGeo(props, "saddle");
  if (saddleG) bike.add(new Mesh(saddleG, saddleMat));
  else {
    const saddle = new Mesh(new BoxGeometry(0.26, 0.04, 0.1), saddleMat);
    saddle.position.set(-0.17, 0.9, 0);
    bike.add(saddle);
  }
  // The drivetrain: chainring, the chain to the rear sprocket, cranks and pedals (moved by the pose).
  const ringM = new Mesh(new TorusGeometry(0.105, 0.01, 6, 36), trim);
  ringM.position.set(0, 0.3, 0.065);
  bike.add(ringM);
  const chain = new MeshStandardMaterial({ color: 0x5a6070, roughness: 0.5, metalness: 0.8 });
  for (const dy of [0.1, -0.1]) {
    const c = limb(0.006, chain);
    setLimb(c, new Vector3(0, 0.3 + dy, 0.065), new Vector3(-0.5, 0.34 + dy * 0.4, 0.065));
    bike.add(c);
  }
  const crankL = limb(0.013, trim);
  const crankR = limb(0.013, trim);
  const pedalG = new BoxGeometry(0.09, 0.018, 0.06);
  const pedalL = new Mesh(pedalG, tyre);
  const pedalR = new Mesh(pedalG, tyre);
  g.add(crankL, crankR, pedalL, pedalR);

  // The rider.
  const skin = new MeshStandardMaterial({ color: 0xc58b62, roughness: 0.7 });
  let suit: Material;
  let kit: Material;
  let legs: Material;
  let shoeM: Material;
  let glove: Material;
  let lidMat: Material;
  let visorMat: Material;
  if (me) {
    const suitBase = lite ? new MeshStandardMaterial({ color: 0x10131c, roughness: 0.3 }) : new MeshPhysicalMaterial({ color: 0x10131c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.6, sheenColor: 0x6a7aa8 });
    suit = rimLight(suitBase, 0xffc45a, 1.15);
    const kt = kitTex("#10131c", "#e8b850", "");
    kit = rimLight(lite ? new MeshStandardMaterial({ map: kt, color: kt ? 0xffffff : 0x10131c, roughness: 0.32 }) : new MeshPhysicalMaterial({ map: kt, color: kt ? 0xffffff : 0x10131c, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.6, sheenColor: 0x6a7aa8 }), 0xffc45a, 1.15);
    legs = suit;
    shoeM = new MeshStandardMaterial({ color: 0xd9ac4e, metalness: 1, roughness: 0.3, emissive: 0x2a1a00, emissiveIntensity: 0.3 });
    glove = shoeM;
    lidMat = new MeshStandardMaterial({ color: 0xd9ac4e, metalness: 1, roughness: 0.3, emissive: 0x2a1a00, emissiveIntensity: 0.3 });
    visorMat = new MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.15 });
  } else {
    const kt = kitTex(spec.jersey, spec.accent, spec.name);
    kit = new MeshStandardMaterial({ map: kt, color: kt ? 0xffffff : spec.jersey, roughness: 0.5 });
    suit = new MeshStandardMaterial({ color: new Color(spec.jersey), roughness: 0.5 });
    legs = new MeshStandardMaterial({ color: new Color(spec.jersey).multiplyScalar(0.18), roughness: 0.55 });
    shoeM = new MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 });
    glove = new MeshStandardMaterial({ color: 0x14161c, roughness: 0.6 });
    lidMat = lite ? new MeshStandardMaterial({ color: new Color(spec.helmet ?? spec.jersey), roughness: 0.25 }) : new MeshPhysicalMaterial({ color: new Color(spec.helmet ?? spec.jersey), roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
    visorMat = new MeshStandardMaterial({ color: 0x223058, roughness: 0.08, metalness: 0.9 });
  }
  const parts = {
    thighL: limb(0.075, legs),
    thighR: limb(0.075, legs),
    shinL: limb(0.055, me ? suit : skin),
    shinR: limb(0.055, me ? suit : skin),
    upL: limb(0.05, suit),
    upR: limb(0.05, suit),
    foreL: limb(0.04, me ? suit : skin),
    foreR: limb(0.04, me ? suit : skin),
  };
  Object.values(parts).forEach((p) => g.add(p));
  const cuff = me ? shoeM : new MeshStandardMaterial({ color: new Color(spec.accent), roughness: 0.5 });
  const joints = {
    kneeL: joint(0.065, legs),
    kneeR: joint(0.065, legs),
    elbL: joint(0.047, cuff),
    elbR: joint(0.047, cuff),
    footL: joint(0.06, shoeM),
    footR: joint(0.06, shoeM),
    handL: joint(0.048, glove),
    handR: joint(0.048, glove),
  };
  Object.values(joints).forEach((p) => g.add(p));
  joints.footL.scale.set(1.8, 0.7, 0.9);
  joints.footR.scale.set(1.8, 0.7, 0.9);
  const torso = new Group();
  g.add(torso);
  const body = new Mesh(new CapsuleGeometry(0.17, 0.42, 6, 16), kit);
  body.rotation.z = -Math.PI / 2;
  body.position.x = 0.3;
  body.scale.set(1, 1, 1.15);
  torso.add(body);
  const hips = new Mesh(new SphereGeometry(0.17, 12, 10), legs);
  hips.scale.set(1.1, 0.9, 1.15);
  torso.add(hips);
  if (!me) {
    const nt = numberTex(spec.label ?? "1", spec.jersey);
    const plate = new Mesh(new PlaneGeometry(0.26, 0.17), new MeshStandardMaterial({ map: nt, color: nt ? 0xffffff : 0xf5f5f7, roughness: 0.6 }));
    plate.rotation.x = -Math.PI / 2;
    plate.rotation.z = -Math.PI / 2;
    plate.position.set(0.12, 0.178, 0);
    torso.add(plate);
  }
  const headG = new Group();
  headG.position.set(0.68, 0.1, 0);
  torso.add(headG);
  const face = new Mesh(new SphereGeometry(0.105, 14, 10), me ? suit : skin);
  face.position.set(0.04, -0.02, 0);
  headG.add(face);
  // An aero helmet: a teardrop drawn back over the shoulders, a stripe in the accent (black for him).
  const stripeMat = me ? new MeshStandardMaterial({ color: 0x10131c, roughness: 0.4 }) : new MeshStandardMaterial({ color: new Color(spec.accent), roughness: 0.35 });
  const helmetG = propGeo(props, "helmet");
  if (helmetG) {
    const lid = new Mesh(helmetG, [lidMat, visorMat, stripeMat]);
    lid.scale.set(0.135 * 1.75, 0.135 * 0.95, 0.135);
    lid.position.set(-0.05, 0.03, 0);
    headG.add(lid);
  } else {
    const lid = new Mesh(new SphereGeometry(0.135, 20, 14), lidMat);
    lid.scale.set(1.75, 0.95, 1);
    lid.position.set(-0.05, 0.03, 0);
    headG.add(lid);
    const stripe = new Mesh(new BoxGeometry(0.44, 0.022, 0.04), stripeMat);
    stripe.position.set(-0.06, 0.158, 0);
    headG.add(stripe);
  }
  const visor = new Mesh(new SphereGeometry(0.112, 14, 8, 0, Math.PI, 0, Math.PI / 2), visorMat);
  visor.rotation.z = -Math.PI / 2;
  visor.position.set(0.08, 0, 0);
  headG.add(visor);
  // His cape: gold cloth from the shoulders, streaming back over the bike at speed.
  let capeGeo: PlaneGeometry | null = null;
  if (me) {
    capeGeo = new PlaneGeometry(1, 1, 6, 14);
    const ct = capeTex();
    const capeMat = lite
      ? new MeshStandardMaterial({ map: ct, color: ct ? 0xffffff : 0xc9962e, roughness: 0.85, side: DoubleSide })
      : new MeshPhysicalMaterial({ map: ct, color: ct ? 0x7a6038 : 0xa07a30, metalness: 0, roughness: 0.85, envMapIntensity: 0.25, sheen: 0.3, sheenColor: 0xfff0b0, side: DoubleSide });
    const cape = new Mesh(capeGeo, capeMat);
    cape.frustumCulled = false;
    g.add(cape);
  }
  const tmp = new Vector3();
  const v1 = new Vector3();
  g.pose = (crank, mode, k, t, speed, headDown = 0) => {
    rear.rotation.z = -crank * 2.6;
    front.rotation.z = -crank * 2.6;
    ringM.rotation.z = -crank;
    const sprint = mode === "sprint" ? k : 0;
    const up = mode === "up" || mode === "win" ? k : 0;
    const hip = new Vector3(lerp(-0.14, -0.02, sprint) - 0.06 * up, lerp(0.98, 1.08, sprint), 0);
    const tAng = lerp(0.12, 0.42, sprint) + 1.05 * up;
    torso.position.copy(hip);
    torso.rotation.z = tAng;
    const shoulder = hip.clone().add(new Vector3(Math.cos(tAng) * 0.6, Math.sin(tAng) * 0.6, 0));
    headG.rotation.z = -tAng * 0.85 + 0.15 * up - 0.55 * headDown;
    for (const [side, sgn, ph] of [["L", -1, 0], ["R", 1, Math.PI]] as const) {
      const a = crank + ph;
      const pedal = new Vector3(Math.cos(a) * 0.17, 0.3 + Math.sin(a) * 0.17, sgn * 0.11);
      setLimb(side === "L" ? crankL : crankR, v1.set(0, 0.3, sgn * 0.085), pedal);
      (side === "L" ? pedalL : pedalR).position.copy(pedal);
      const h = hip.clone().add(new Vector3(0, 0, sgn * 0.1));
      const knee = ik(h, pedal, 0.47, 0.47, new Vector3(1, 0.3, 0));
      setLimb(parts[`thigh${side}`], h, knee);
      setLimb(parts[`shin${side}`], knee, pedal);
      joints[`knee${side}`].position.copy(knee);
      joints[`foot${side}`].position.copy(pedal).add(new Vector3(0.03, -0.01, 0));
      const sh = shoulder.clone().add(new Vector3(-0.02, -0.02, sgn * 0.17));
      let hand = new Vector3(0.56, 0.74, sgn * 0.19);
      if (mode === "win") hand = sh.clone().add(new Vector3(0.05 - 0.08 * k, 0.55 * k + 0.05, sgn * (0.12 + 0.18 * k)));
      else if (mode === "up") hand = hand.lerp(new Vector3(0.48, 0.86, sgn * 0.21), k);
      const elb = ik(sh, hand, 0.31, 0.31, mode === "win" ? new Vector3(0, 0, sgn) : new Vector3(-0.2, -1, sgn * 0.6));
      setLimb(parts[`up${side}`], sh, elb);
      setLimb(parts[`fore${side}`], elb, hand);
      joints[`elb${side}`].position.copy(elb);
      joints[`hand${side}`].position.copy(hand);
    }
    if (capeGeo) {
      const p = capeGeo.attributes["position"]!;
      const uvA = capeGeo.attributes["uv"]!;
      const top = shoulder.clone().add(new Vector3(-0.06, 0.06, 0));
      const lift = clamp(speed, 0, 1);
      const back = new Vector3(-Math.cos(tAng), -Math.sin(tAng), 0);
      const CL = 0.85;
      for (let i = 0; i < p.count; i++) {
        const u = uvA.getX(i);
        const v = 1 - uvA.getY(i);
        const w = 0.24 + 0.18 * v;
        const ripple = Math.sin(v * 7 - t * 16 + u * 2) * 0.05 * v * (0.4 + lift) + Math.sin(u * 9 + t * 11) * 0.015 * v;
        const onBack = Math.min(v * CL, 0.6);
        const off = Math.max(0, v * CL - 0.6);
        tmp.copy(top).addScaledVector(back, onBack).add(v1.set(0, 0.12, 0));
        tmp.add(v1.set(-off, off * lerp(-1.2, 0.1, lift), 0));
        tmp.add(v1.set(0, ripple + 0.05 * Math.sin(u * Math.PI) * (0.3 + v), (u - 0.5) * w + Math.sin(t * 5 + v * 3) * 0.025 * v));
        p.setXYZ(i, tmp.x, tmp.y, tmp.z);
      }
      p.needsUpdate = true;
      capeGeo.computeVertexNormals();
    }
  };
  const basis = new Matrix4();
  g.place = (s, e, rock = 0) => {
    const f = ss3dFrame(s, e);
    const fwd = new Vector3(...f.fwd);
    const n = new Vector3(...f.normal).applyAxisAngle(fwd, rock);
    const z = new Vector3().crossVectors(fwd, n).normalize();
    basis.makeBasis(fwd, n, z);
    g.quaternion.setFromRotationMatrix(basis);
    g.position.copy(TP(s, e));
  };
  g.pose(0, "race", 1, 0, 1);
  const meshes: Mesh[] = [];
  g.traverse((o) => {
    if ((o as Mesh).isMesh) {
      (o as Mesh).castShadow = spec.shadows !== false && !lite;
      meshes.push(o as Mesh);
    }
  });
  g.parts = meshes;
  // His outline's sample: each rigid part's extreme vertices along 26 directions (picked once from its geometry), and
  // every vertex of the cape (it moves): a close hull of him, cheap to project each frame.
  const dirs: Vector3[] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (i || j || k) dirs.push(new Vector3(i, j, k).normalize());
  const picks = meshes.map((m) => {
    const pos = m.geometry.attributes["position"]!;
    if (m.geometry === capeGeo) return Array.from({ length: pos.count }, (_, i) => i);
    const set = new Set<number>();
    const pv = new Vector3();
    for (const d of dirs) {
      let best = -Infinity;
      let at = 0;
      for (let i = 0; i < pos.count; i++) {
        const v = pv.fromBufferAttribute(pos, i).dot(d);
        if (v > best) {
          best = v;
          at = i;
        }
      }
      set.add(at);
    }
    return [...set];
  });
  const inv = new Matrix4();
  const rel = new Matrix4();
  const pv = new Vector3();
  g.sample = () => {
    g.updateMatrixWorld(true);
    inv.copy(g.matrixWorld).invert();
    const out: [number, number, number][] = [];
    meshes.forEach((m, k) => {
      if (!m.visible) return;
      rel.multiplyMatrices(inv, m.matrixWorld);
      const pos = m.geometry.attributes["position"]!;
      for (const i of picks[k]!) {
        pv.fromBufferAttribute(pos, i).applyMatrix4(rel);
        out.push([pv.x, pv.y, pv.z]);
      }
    });
    return out;
  };
  // Every material of him, with its own opacity (the fade multiplies it); flipped to transparent only while faded.
  const mats: { m: Material; o: number; t: boolean }[] = [];
  const seenMat = new Set<Material>();
  g.traverse((o) => {
    const ms = (o as Mesh).material as Material | Material[] | undefined;
    for (const m of Array.isArray(ms) ? ms : ms ? [ms] : []) {
      if (seenMat.has(m)) continue;
      seenMat.add(m);
      mats.push({ m, o: m.opacity, t: m.transparent });
    }
  });
  let faded = 1;
  g.fade = (alpha) => {
    const a = Math.round(Math.min(1, Math.max(0, alpha)) * 100) / 100;
    if (a === faded) return;
    const was = faded < 1;
    faded = a;
    for (const x of mats) {
      x.m.opacity = x.o * a;
      const t = x.t || a < 1;
      if (x.m.transparent !== t || was !== a < 1) {
        x.m.transparent = t;
        x.m.needsUpdate = true;
      }
    }
  };
  return g;
}

/* ================================ The infield ================================ */

function simpleBike(col: string): Group {
  const g = new Group();
  const black = new MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.7 });
  const fr = new MeshStandardMaterial({ color: new Color(col), roughness: 0.3 });
  for (const x of [-0.5, 0.52]) {
    const w = new Mesh(new TorusGeometry(0.33, 0.02, 6, 32), black);
    w.position.set(x, 0.34, 0);
    g.add(w);
  }
  const tube = (a: Vector3, b: Vector3, r: number) => {
    const d = b.clone().sub(a);
    const m = new Mesh(new CylinderGeometry(r, r, d.length(), 8), fr);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Y, d.normalize());
    g.add(m);
  };
  const BB = new Vector3(0, 0.3, 0);
  const seat = new Vector3(-0.17, 0.86, 0);
  const head = new Vector3(0.42, 0.8, 0);
  tube(BB, seat, 0.03);
  tube(BB, head, 0.034);
  tube(seat, head, 0.024);
  tube(BB, new Vector3(-0.5, 0.34, 0), 0.018);
  tube(seat, new Vector3(-0.5, 0.34, 0), 0.016);
  tube(head, new Vector3(0.52, 0.34, 0), 0.026);
  return g;
}

function person(col: string, skinHex = 0xd9a37b): Group {
  const g = new Group();
  const body = new Mesh(new CapsuleGeometry(0.2, 0.75, 4, 10), new MeshStandardMaterial({ color: new Color(col), roughness: 0.6 }));
  body.position.y = 1.0;
  const legs = new Mesh(new CapsuleGeometry(0.15, 0.6, 4, 8), new MeshStandardMaterial({ color: 0x1a1d28, roughness: 0.7 }));
  legs.position.y = 0.45;
  legs.scale.set(1.25, 1, 1);
  const head = new Mesh(new SphereGeometry(0.13, 12, 10), new MeshStandardMaterial({ color: skinHex, roughness: 0.7 }));
  head.position.y = 1.62;
  g.add(legs, body, head);
  return g;
}

export interface InfieldScreen {
  lap: string;
  order: readonly string[];
  title: string;
}

/** Six team pods along the straights, pools of light, and the big screen in the middle. */
export function infieldDress(scene: Scene, props: PropSet | null, lite: boolean): { setScreen(s: InfieldScreen): void; tick(t: number): void } {
  const pool = radialTex("rgba(255,240,215,0.55)", "rgba(255,240,215,0)");
  const rollers: { r: Rider; ph: number }[] = [];
  TEAMS.forEach((tm, i) => {
    const side = i < 3 ? 1 : -1;
    const zc = -20 + (i % 3) * 20;
    const pod = new Group();
    pod.position.set(side * 13.5, 0, -zc);
    pod.rotation.y = side > 0 ? 0 : Math.PI;
    scene.add(pod);
    const col = new Color(tm.jersey);
    const mat = new Mesh(new PlaneGeometry(7, 8.2), new MeshStandardMaterial({ color: col.clone().multiplyScalar(0.35), roughness: 0.8 }));
    mat.rotation.x = -Math.PI / 2;
    mat.position.y = 0.01;
    pod.add(mat);
    if (pool) {
      const lp = new Mesh(new PlaneGeometry(11, 11), new MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: AdditiveBlending }));
      lp.rotation.x = -Math.PI / 2;
      lp.position.y = 0.03;
      pod.add(lp);
    }
    const wallTex = canvasTex(512, 160, (g, w, h) => {
      g.fillStyle = tm.jersey;
      g.fillRect(0, 0, w, h);
      g.fillStyle = tm.accent;
      g.fillRect(0, h - 26, w, 26);
      g.fillStyle = tm.name === "JOULZ" ? "#F2C75C" : tm.jersey === "#F5F5F7" ? "#0b1020" : "#ffffff";
      g.font = `900 92px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(tm.name, w / 2, h / 2 - 8);
    });
    const dark = new MeshStandardMaterial({ color: 0x141a2a });
    const wall = new Mesh(new BoxGeometry(0.25, 2.5, 7.6), [new MeshStandardMaterial({ map: wallTex, color: wallTex ? 0xffffff : tm.jersey, emissive: 0xffffff, emissiveMap: wallTex, emissiveIntensity: wallTex ? 0.45 : 0, roughness: 0.5 }), dark, dark, dark, dark, dark]);
    wall.position.set(-3.2, 1.25, 0);
    pod.add(wall);
    const canopy = new Mesh(new BoxGeometry(6.4, 0.14, 7.6), new MeshStandardMaterial({ color: col, roughness: 0.5, emissive: col, emissiveIntensity: 0.15 }));
    canopy.position.set(0, 2.9, 0);
    canopy.rotation.z = -0.08;
    pod.add(canopy);
    const strip = new Mesh(new BoxGeometry(0.12, 0.05, 7), new MeshBasicMaterial({ color: new Color(0xfff2dc).multiplyScalar(2) }));
    strip.position.set(1.6, 2.72, 0);
    pod.add(strip);
    for (const zz of [-3.6, 3.6]) {
      const post = new Mesh(new CylinderGeometry(0.05, 0.05, 2.9, 8), new MeshStandardMaterial({ color: 0x9aa3b4, metalness: 0.8, roughness: 0.3 }));
      post.position.set(2.9, 1.45, zz);
      pod.add(post);
    }
    for (const zz of [-2.4, -0.9]) {
      const b = simpleBike(tm.jersey === "#10131C" ? "#F2C75C" : tm.jersey);
      b.position.set(-2.4, 0.12, zz);
      b.rotation.y = Math.PI / 2;
      pod.add(b);
    }
    const c1 = person(tm.jersey === "#F5F5F7" ? "#c9ced8" : tm.jersey);
    c1.position.set(2.6, 0, 2.2);
    pod.add(c1);
    const c2 = person("#1c2238");
    c2.position.set(0.4, 0, -2.6);
    pod.add(c2);
    const board = new Mesh(new BoxGeometry(0.06, 0.5, 0.7), new MeshStandardMaterial({ color: 0xf5f5f7, emissive: 0xffffff, emissiveIntensity: 0.3 }));
    board.position.set(2.95, 1.35, 2.2);
    pod.add(board);
    // A rider warming up on rollers (the light tier leaves them off: twelve jointed riders cost too much there).
    if (!lite) {
      const r = buildRider({ ...tm, label: String(i + 1), shadows: false }, props, lite);
      r.position.set(0.6, 0.22, 1.1);
      pod.add(r);
      rollers.push({ r, ph: i * 1.3 });
    }
    const drum = new MeshStandardMaterial({ color: 0x9aa3b4, metalness: 0.9, roughness: 0.25 });
    for (const x of [-0.58, -0.42, 0.52]) {
      const d = new Mesh(new CylinderGeometry(0.055, 0.055, 0.5, 12), drum);
      d.rotation.x = Math.PI / 2;
      d.position.set(0.6 + x, 0.07, 1.1);
      pod.add(d);
    }
  });

  // The big screen: two faces back to back on a dark frame.
  const live = liveCanvas(1024, 576);
  const frame = new Mesh(new BoxGeometry(0.7, 9.6, 16.6), new MeshStandardMaterial({ color: 0x0b0f1c, roughness: 0.5, metalness: 0.4 }));
  frame.position.set(0, 6.4, 0);
  scene.add(frame);
  const faceMat = new MeshBasicMaterial({ map: live.tex, color: live.tex ? new Color(1.25, 1.25, 1.25) : new Color(0x0a1230) });
  for (const sgn of [1, -1]) {
    const face = new Mesh(new PlaneGeometry(16, 9), faceMat);
    face.position.set(sgn * 0.36, 6.4, 0);
    face.rotation.y = (sgn * Math.PI) / 2;
    scene.add(face);
  }
  for (const zz of [-6, 6]) {
    const leg = new Mesh(new BoxGeometry(0.5, 1.8, 0.5), new MeshStandardMaterial({ color: 0x1a2030, metalness: 0.6, roughness: 0.4 }));
    leg.position.set(0, 0.9, zz);
    scene.add(leg);
  }
  const glowT2 = radialTex("rgba(120,170,255,0.35)", "rgba(120,170,255,0)");
  if (glowT2) {
    const glow = new Mesh(new PlaneGeometry(22, 14), new MeshBasicMaterial({ map: glowT2, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.04;
    scene.add(glow);
  }
  const COL: Record<string, string> = { ROSSO: "#E8374A", AZUR: "#2F6BFF", VERDE: "#4CC24A", NOVA: "#B06CFF", BLANC: "#F5F5F7", YOU: "#F2C75C" };
  let key = "";
  const setScreen = ({ lap, order, title }: InfieldScreen) => {
    const k = JSON.stringify([lap, order, title]);
    if (k === key) return;
    key = k;
    const g = live.g;
    if (!g || !live.tex) return;
    const W = 1024;
    const H = 576;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0a1230");
    bg.addColorStop(1, "#05070f");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#E8374A";
    g.fillRect(40, 40, 120, 52);
    g.fillStyle = "#fff";
    g.font = `900 36px ${FONT}`;
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillText(title, 58, 67, 96);
    g.fillStyle = "#F2C75C";
    g.font = `900 44px ${FONT}`;
    g.fillText(`SLIPSTREAM · ${lap}`, 186, 67, W - 230);
    order.forEach((n, i) => {
      const y = 132 + i * 70;
      g.fillStyle = n === "YOU" ? "rgba(242,199,92,0.22)" : "rgba(255,255,255,0.06)";
      g.fillRect(40, y, W - 80, 58);
      g.fillStyle = COL[n] ?? "#fff";
      g.fillRect(40, y, 14, 58);
      g.fillStyle = n === "YOU" ? "#F2C75C" : "#eef2ff";
      g.font = `900 40px ${FONT}`;
      g.fillText(`${i + 1}`, 80, y + 30);
      g.fillText(n === "YOU" ? "CAPTAIN JOULZ" : n, 150, y + 30);
    });
    live.tex.needsUpdate = true;
  };
  return {
    setScreen,
    tick(t: number) {
      rollers.forEach(({ r, ph }) => r.pose(t * 9 + ph, "race", 1, t, 0.2));
    },
  };
}

/* ================================ The finish ================================ */

export interface FinishLine {
  setLap(n: number, gold: boolean): void;
  /** swing: the bell's angle (rad); strike: 0 … 1, the glow of the last strike. */
  setBell(swing: number, strike: number): void;
  /** Where the bell hangs (scene), for DING. */
  bellAt: Vector3;
  tick(t: number): void;
}

/** The line lit under a gantry with the FINISH sign and lamps, the photo-finish post, the bell and the lap board. */
export function finishLine(scene: Scene): FinishLine {
  const band = (w: number, col: Color | number, up: number) => {
    const pos: number[] = [];
    const idx: number[] = [];
    const es = [-0.9, 0, 1, 2, 3, 4, 5, 6, TRACK_E];
    for (const sx of [-w, w])
      for (const e of es) {
        const p = TP(sx, e, up);
        pos.push(p.x, p.y, p.z);
      }
    const n = es.length;
    for (let j = 0; j < n - 1; j++) idx.push(j, n + j, j + 1, j + 1, n + j, n + j + 1);
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const m = new Mesh(g, new MeshBasicMaterial({ color: col, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    scene.add(m);
    return m;
  };
  const white = band(0.36, new Color(0xfff6e6).multiplyScalar(1.5), 0.012);
  band(0.04, 0x0c0c10, 0.02);
  const poolT = radialTex("rgba(255,244,220,0.42)", "rgba(255,244,220,0)");
  if (poolT) scene.add(lapStrip(-3.5, 3.5, 0.5, (x) => [TP(x, -0.6, 0.03), TP(x, 3.2, 0.03), TP(x, TRACK_E, 0.03)], new MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }), 7));
  const metal = new MeshStandardMaterial({ color: 0x1a2032, roughness: 0.35, metalness: 0.7 });
  const goldM = new MeshStandardMaterial({ color: 0xe0b55a, metalness: 1, roughness: 0.25, emissive: 0x3a2400, emissiveIntensity: 0.6 });
  const pIn = TP(0, -1.7);
  const pOut = TP(0, TRACK_E + 0.9, 0);
  pOut.y = pIn.y;
  const TOP = 7.4;
  for (const p of [pIn, pOut]) {
    const m = new Mesh(new BoxGeometry(0.4, TOP, 0.4), metal);
    m.position.set(p.x, TOP / 2, p.z);
    scene.add(m);
  }
  const span = pIn.distanceTo(pOut);
  const bar = new Mesh(new BoxGeometry(span + 0.4, 0.9, 0.5), metal);
  bar.position.set((pIn.x + pOut.x) / 2, TOP - 0.45, (pIn.z + pOut.z) / 2);
  bar.lookAt(pOut.x, TOP - 0.45, pOut.z);
  bar.rotateY(Math.PI / 2);
  scene.add(bar);
  const trimB = new Mesh(new BoxGeometry(span + 0.42, 0.06, 0.52), goldM);
  trimB.position.copy(bar.position).add(new Vector3(0, -0.46, 0));
  trimB.quaternion.copy(bar.quaternion);
  scene.add(trimB);
  const signTex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = "#06080f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.font = `900 84px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("FINISH", w * 0.5, h / 2 + 4);
    g.fillStyle = "#F2C75C";
    g.font = `900 56px ${FONT}`;
    g.fillText("JOULZ", w * 0.14, h / 2 + 4);
    g.fillText("JOULZ", w * 0.86, h / 2 + 4);
  });
  for (const sgn of [1, -1]) {
    const sign = new Mesh(new PlaneGeometry(span, span / 8), new MeshBasicMaterial({ map: signTex, color: signTex ? new Color(1.3, 1.3, 1.3) : new Color(0x06080f) }));
    sign.position.copy(bar.position);
    sign.quaternion.copy(bar.quaternion);
    sign.rotateY(sgn > 0 ? 0 : Math.PI);
    sign.translateZ(0.26);
    scene.add(sign);
  }
  const lamps: Sprite[] = [];
  for (let k = 0; k <= 8; k++) {
    const sp = glowSprite(0xfff2dc, 1.1);
    sp.position.copy(pIn.clone().lerp(pOut, 0.06 + 0.88 * (k / 8))).setY(TOP - 1.05);
    scene.add(sp);
    lamps.push(sp);
  }
  const pf = TP(0, -1.3);
  const pfPole = new Mesh(new CylinderGeometry(0.06, 0.06, 2.4, 8), metal);
  pfPole.position.set(pf.x, 1.2, pf.z + 0.9);
  scene.add(pfPole);
  const pcam = new Mesh(new BoxGeometry(0.4, 0.3, 0.5), metal);
  pcam.position.set(pf.x, 2.5, pf.z + 0.9);
  scene.add(pcam);
  const red = glowSprite(0xff3048, 0.6, 1, true);
  red.position.set(pf.x + 0.22, 2.6, pf.z + 0.9);
  scene.add(red);
  // The bell, hung from a bracket on the infield post, and its glow when struck.
  const bellG = new Group();
  bellG.position.set(pIn.x + 0.3, 4.6, pIn.z + 0.5);
  scene.add(bellG);
  const prof: Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    prof.push(new Vector2(0.06 + 0.36 * Math.pow(k, 1.6) + (k > 0.85 ? (k - 0.85) * 0.6 : 0), -k * 0.62));
  }
  bellG.add(new Mesh(new LatheGeometry(prof, 24), new MeshStandardMaterial({ color: 0xe8bc5a, metalness: 1, roughness: 0.2, emissive: 0x4a3000, emissiveIntensity: 0.6, side: DoubleSide })));
  const arm = new Mesh(new BoxGeometry(0.06, 0.06, 0.7), metal);
  arm.position.set(pIn.x + 0.15, 4.62, pIn.z + 0.15);
  scene.add(arm);
  const ring = glowSprite(0xffd36a, 0.6, 0, true);
  ring.position.copy(bellG.position).add(new Vector3(0, -0.35, 0));
  scene.add(ring);
  // The lap board: the laps to go, white on black, lit.
  const lc = liveCanvas(256, 320);
  const lb = new Mesh(new BoxGeometry(1.6, 2.0, 0.14), [metal, metal, metal, metal, new MeshBasicMaterial({ map: lc.tex, color: lc.tex ? 0xffffff : 0x05070d }), metal]);
  const lbp = TP(-4.5, -1.9);
  lb.position.set(lbp.x, 2.3, lbp.z);
  lb.rotation.y = 0.5;
  scene.add(lb);
  const lbPost = new Mesh(new CylinderGeometry(0.06, 0.06, 1.3, 8), metal);
  lbPost.position.set(lbp.x, 0.65, lbp.z);
  scene.add(lbPost);
  let lapKey = "";
  const setLap = (n: number, gold: boolean) => {
    const k = `${n}:${gold}`;
    if (k === lapKey) return;
    lapKey = k;
    const g = lc.g;
    if (!g || !lc.tex) return;
    g.fillStyle = "#05070d";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = gold ? "#F2C75C" : "#3a4566";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 310);
    g.fillStyle = gold ? "#F2C75C" : "#ffffff";
    g.font = `900 220px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 128, 172);
    lc.tex.needsUpdate = true;
  };
  setLap(3, false);
  return {
    setLap,
    setBell(swing, strike) {
      bellG.rotation.z = swing;
      ring.material.opacity = strike;
      ring.scale.setScalar(lerp(0.6, 2.6, strike));
    },
    bellAt: bellG.position.clone().add(new Vector3(0, -0.2, 0)),
    tick(t) {
      white.material.color.setScalar(1.35 + 0.15 * Math.sin(t * 3));
      lamps.forEach((l, i) => l.material.color.setRGB(1, 0.95, 0.86).multiplyScalar(0.85 + 0.15 * Math.sin(t * 4 + i)));
      red.material.opacity = 0.6 + 0.4 * (Math.sin(t * 9) > 0 ? 1 : 0);
    },
  };
}

/* ================================ The sim's bounds drawn ================================ */

function bandGeometry(rows: number): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array((rows + 1) * 2 * 3), 3));
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i++) {
    uv.push(0, i / rows, 1, i / rows);
    if (i < rows) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Fills a band's rows from s0 to s1 between e0 and e1, `up` over the boards (row 0 at s1, the front). */
function setBand(g: BufferGeometry, s0: number, s1: number, e0: number, e1: number, up: number): void {
  const a = g.attributes["position"] as BufferAttribute;
  const rows = a.count / 2 - 1;
  for (let i = 0; i <= rows; i++) {
    const s = s1 - ((s1 - s0) * i) / rows;
    const p = ss3dP(s, e0, up);
    const q = ss3dP(s, e1, up);
    a.setXYZ(i * 2, p[0], p[1], p[2]);
    a.setXYZ(i * 2 + 1, q[0], q[1], q[2]);
  }
  a.needsUpdate = true;
  g.computeBoundingSphere();
}

/** The draft wedge's lift over the boards (m): too small to show past 2 px; a polygon offset keeps it over the wood. */
export const SS3D_DRAFT_UP = 0.002;

export interface DraftFx {
  mesh: Mesh;
  /** Shows the slipstream behind a rival: s0 … s1 round the race, e0 … e1 up the banking (its bound); lit when you ride in it. */
  set(bound: { s0: number; s1: number; e0: number; e1: number } | null, on: boolean, t: number): void;
}

/** A cyan wedge on the boards behind a rival (exactly the sim's slipstream), with air flowing back through it. */
export function draftFx(scene: Scene): DraftFx {
  const tex = canvasTex(64, 256, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, "rgba(63,215,242,0.95)");
    lg.addColorStop(1, "rgba(63,215,242,0.25)");
    g.fillStyle = lg;
    g.fillRect(0, 0, w, h);
    const rg = g.createLinearGradient(0, 0, w, 0);
    rg.addColorStop(0, "rgba(0,0,0,0.55)");
    rg.addColorStop(0.5, "rgba(0,0,0,0)");
    rg.addColorStop(1, "rgba(0,0,0,0.55)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  });
  const mat = new MeshBasicMaterial({ map: tex, color: 0x6fe6ff, transparent: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const geo = bandGeometry(24);
  const mesh = new Mesh(geo, mat);
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const air = particles(28, 0x7fe9ff, 0.9);
  scene.add(air);
  // Wind streaks pulled back through the draft, faster and brighter while you ride in it.
  const NS = 16;
  const sPos = new Float32Array(NS * 6);
  const sCol = new Float32Array(NS * 6);
  const sGeo = new BufferGeometry();
  sGeo.setAttribute("position", new BufferAttribute(sPos, 3));
  sGeo.setAttribute("color", new BufferAttribute(sCol, 3));
  const streaks = new LineSegments(sGeo, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  streaks.frustumCulled = false;
  streaks.renderOrder = 3;
  scene.add(streaks);
  return {
    mesh,
    set(bound, on, t) {
      mesh.visible = air.visible = streaks.visible = !!bound;
      if (!bound) return;
      mat.opacity = on ? 0.62 : 0.26;
      setBand(geo, bound.s0, bound.s1, bound.e0, bound.e1, SS3D_DRAFT_UP);
      const len = bound.s1 - bound.s0;
      const e = (bound.e0 + bound.e1) / 2;
      const half = (bound.e1 - bound.e0) / 2;
      for (let i = 0; i < 28; i++) {
        const ph = (i * 0.137 + t * 1.6) % 1;
        const across = (((i * 0.618) % 1) - 0.5) * lerp(0.6, 1.4, ph) * (half / 0.9);
        const p = ss3dP(bound.s1 - 0.5 - ph * (len - 0.5), e + across, 0.25 + ((i * 0.37) % 1) * 0.9);
        air.setP(i, p[0], p[1], p[2], lerp(1, 0.4, ph) * 0.3, (on ? 1 : 0.45) * (1 - ph));
      }
      air.commit();
      for (let i = 0; i < NS; i++) {
        const ph = (i * 0.173 + t * (on ? 2.6 : 1.5)) % 1;
        const a = 0.3 + ph * Math.max(0.5, len - 1.3);
        const across = (((i * 0.618) % 1) - 0.5) * lerp(0.7, 1.3, ph) * (half / 0.9);
        const up = 0.25 + ((i * 0.37) % 1) * 1.05;
        const p1 = ss3dP(bound.s1 - a, e + across, up);
        const p2 = ss3dP(bound.s1 - a - (on ? 1.3 : 0.8), e + across, up);
        sPos.set([...p1, ...p2], i * 6);
        const b = (on ? 1 : 0.35) * Math.sin(ph * Math.PI);
        sCol.set([0.45 * b, 0.75 * b, 0.82 * b, 0.08 * b, 0.3 * b, 0.4 * b], i * 6);
      }
      sGeo.attributes["position"]!.needsUpdate = true;
      sGeo.attributes["color"]!.needsUpdate = true;
    },
  };
}

export interface ChevronBand {
  mesh: Mesh;
  /** The band's ends (m round the lap) and whether it is the perfect band. */
  s0: number;
  s1: number;
  perfect: boolean;
}

/** The chevrons' lift over the boards (m). */
export const SS3D_CHEVRON_UP = 0.004;

/**
 * The swoop's dive window, painted high on the banking round each bend's exit: gold chevrons pointing down the
 * banking, brightest over the perfect band, dimmer out to the good window's ends (exactly the sim's).
 */
export function chevrons(scene: Scene, lv: { swoopPerfect: number; swoopGood: number }): { bands: ChevronBand[]; set(lit: number): void } {
  const tex = canvasTex(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    g.strokeStyle = "rgba(255,214,110,1)";
    g.lineWidth = 12;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let i = 0; i < 4; i++) {
      const x = 24 + i * 62;
      g.beginPath();
      g.moveTo(x, 18);
      g.lineTo(x + 26, 64);
      g.lineTo(x, 110);
      g.stroke();
    }
  });
  if (tex) tex.wrapT = RepeatWrapping;
  const bright = new MeshBasicMaterial({ map: tex, color: 0xffd36a, transparent: true, opacity: 0.9, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const dim = new MeshBasicMaterial({ map: tex, color: 0xffd36a, transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const bands: ChevronBand[] = [];
  const add = (s0: number, s1: number, perfect: boolean) => {
    const rows = Math.max(2, Math.ceil((s1 - s0) / 0.5));
    const g = bandGeometry(rows);
    setBand(g, s0, s1, SS3D.chevE1, SS3D.chevE0, SS3D_CHEVRON_UP);
    // One chevron every 1.8 m along (the texture's four across the band).
    const uv = g.attributes["uv"]!;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * (s1 - s0)) / 1.8);
    const mesh = new Mesh(g, perfect ? bright : dim);
    mesh.renderOrder = 3;
    scene.add(mesh);
    bands.push({ mesh, s0, s1, perfect });
  };
  for (const exit of SS3D_EXITS) {
    const b = ss3dChevronBands(exit, lv);
    add(b.perfect[0], b.perfect[1], true);
    add(b.good[0][0], b.good[0][1], false);
    add(b.good[1][0], b.good[1][1], false);
  }
  return {
    bands,
    /** lit 0 … 1: how strongly they show (faint while you ride the lanes, lit while you're up on the banking). */
    set(lit: number) {
      bright.opacity = lerp(0.22, 0.95, lit);
      dim.opacity = lerp(0.1, 0.45, lit);
    },
  };
}

/** The cover window: a gold ring on the boards behind the attacker's wheel, shrinking as the window runs out. */
export function coverRing(scene: Scene): { mesh: Mesh; set(at: { s: number; e: number; scale: number } | null): void } {
  const mesh = new Mesh(new RingGeometry(SS3D.ringR0, SS3D.ringR1, 48), new MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.95, depthWrite: false, side: DoubleSide, fog: false }));
  mesh.renderOrder = 4;
  mesh.visible = false;
  scene.add(mesh);
  const halo = glowSprite(0xffd36a, 2.6, 0.5, false);
  halo.visible = false;
  scene.add(halo);
  const zAxis = new Vector3(0, 0, 1);
  return {
    mesh,
    set(at) {
      mesh.visible = halo.visible = !!at;
      if (!at) return;
      mesh.position.copy(TP(at.s, at.e, 0.03));
      mesh.quaternion.setFromUnitVectors(zAxis, new Vector3(...ss3dFrame(at.s, at.e).normal));
      mesh.scale.setScalar(at.scale);
      halo.position.copy(TP(at.s, at.e, 0.15));
      halo.scale.setScalar(2.4 * at.scale);
    },
  };
}

/** Confetti over the line on a win: gold and white flakes drifting down. */
export function confettiFx(scene: Scene) {
  const N = 220;
  const pts = particles(N, 0xf2c75c, 1);
  scene.add(pts);
  const R = rng(5);
  const seeds = Array.from({ length: N }, () => [R() * 2 - 1, R() * 2 - 1, R(), R()] as const);
  seeds.forEach((_, i) => pts.tint(i, i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xf2c75c : 0xffe08a));
  return {
    update(t: number, base: Vector3) {
      seeds.forEach(([a, b, c, d], i) => {
        const tt = Math.max(0, t - 0.9 - c * 0.6);
        const y = 9 - tt * (1.6 + d) + Math.sin(tt * 4 + i) * 0.2;
        const on = t > 0.9 && y > 0 ? 1 : 0;
        pts.setP(i, base.x + a * 6 + Math.sin(tt * 2 + i) * 0.6, base.y + y, base.z + b * 9, 0.42, on);
      });
      pts.commit();
    },
  };
}

/* ================================ The reveal's line ================================ */

/** The race's line as tubes (cyan drafting, gold swooping or sprinting, white-ish plain) and a white dot at each pass. */
export function buildRevealLine(scene: Scene, line: readonly { s: number; e: number; kind: 0 | 1 | 2 }[], passes: readonly { s: number; e: number }[]): void {
  const COL = [0xdfe6f5, 0x3fd7f2, 0xf2c75c];
  let i = 0;
  while (i < line.length - 1) {
    const kind = line[i]!.kind;
    const pts: Vector3[] = [];
    let j = i;
    for (; j < line.length; j++) {
      pts.push(TP(line[j]!.s, line[j]!.e, 0.15));
      if (j > i && line[j]!.kind !== kind) break;
    }
    if (pts.length >= 2) {
      const curve = new CatmullRomCurve3(pts);
      scene.add(new Mesh(new TubeGeometry(curve, Math.max(8, pts.length * 2), kind === 0 ? 0.4 : 0.55, 6, false), new MeshBasicMaterial({ color: COL[kind]!, fog: false })));
    }
    i = Math.max(i + 1, j);
  }
  const dotG = new SphereGeometry(1.3, 16, 12);
  const dotM = new MeshBasicMaterial({ color: 0xffffff, fog: false });
  for (const p of passes) {
    const m = new Mesh(dotG, dotM);
    m.position.copy(TP(p.s, p.e, 0.9));
    scene.add(m);
  }
}

/** The hall's light mirrored by the varnish and the kit (an environment map: the roof's rows, the wall's ring). */
export function hallEnv(renderer: WebGLRenderer, scene: Scene): void {
  const env = new Scene();
  env.background = new Color(0x04060c);
  const hot = (hex: number, k: number) => new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k), side: DoubleSide });
  for (let z = -98; z <= 98; z += 14) {
    const b = new Mesh(new BoxGeometry(92, 0.5, 1.6), hot(0xfff2dc, 7));
    b.position.set(0, 28, z);
    env.add(b);
  }
  const ring = new Mesh(new TorusGeometry(55, 0.9, 6, 96), hot(0xffd9a0, 3.5));
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1, 1.7, 1);
  ring.position.y = 15;
  env.add(ring);
  const stands = new Mesh(new CylinderGeometry(62, 46, 22, 64, 1, true), hot(0x1c2540, 1));
  stands.scale.set(1, 1, 1.75);
  stands.position.y = 6;
  env.add(stands);
  const pm = new PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.015, 0.1, 400);
  scene.environment = rt.texture;
  scene.environmentIntensity = 0.6;
  pm.dispose();
  env.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as Material).dispose();
    }
  });
}
