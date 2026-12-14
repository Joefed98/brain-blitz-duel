/**
 * Tilt in 3D (the 3D engine's pilot, 14 Dec 2026; display only). The Strategy gallery's look (#714), made to read as
 * 3D in Joe's look round (14 Dec 2026, 12:45): today's 2D walnut disc (its own image, so the colour matches) under a
 * lacquer shine, on its brass ring over the walnut table; a camera leaned 20° back from straight down; walls and gates
 * with real height casting soft shadows; the board tipping a few degrees as it turns; glass marbles reflecting the
 * room; recessed cups; a marble that drops into the pit on a fall. It only reads the sim's state (CLAUDE.md rule 1): the
 * stage runs the same sim, input log and pointer mapping whether this view or the 2D renderer draws.
 *
 * Placement comes from tilt3dLayout.ts (three-free, the bounds check's source); everything drawn over the world (HUD
 * pills, the success layer, the finish plaque) from the 2D renderer's `drawTiltOverlay`, on the stage's transparent 2D
 * canvas. The light tier (software GL, host.ts) draws the same scene with Lambert materials and no shadows.
 */
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  AdditiveBlending,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  Object3D,
  PlaneGeometry,
  LatheGeometry,
  MirroredRepeatWrapping,
  DoubleSide,
  Matrix4,
  NormalBlending,
  ShadowMaterial,
  Vector2,
  LinearSRGBColorSpace,
  ReplaceStencilOp,
  SRGBColorSpace,
  TextureLoader,
  type Material,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { strategyArtUrl } from "@/lib/arcade/strategyArt";
import { TILT_X_FALL_HOLD, TILT_X_H, TILT_X_W, type Maze, type TiltState } from "@/lib/arcade/tilt";
import { KEY_COLOURS, TILT_MARBLE_AMBER, TILT_MARBLE_BLUE, discRadiusX, drawTiltOverlay, drawWalnutTable, tiltFillZoom } from "@/lib/arcade/tiltArt.renderer";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type Prop, type PropSet } from "../loader";
import { cameraMatrices, project, topDownPose, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";
import { ease, rigMemory } from "../rig";
import type { ThreeView, ThreeViewModule } from "../view";
import { TILT_3D_URL } from "./tilt3d.data";
import { TILT3D, cupPiece, gatePieces, icePieces, keyBasis, keyPieces, marblePiece, mazeOf, pitPieces, wallPieces, wallWidthFor, type Piece } from "./tilt3dLayout";

const FP = 256;
const W = TILT_X_W;
const H = TILT_X_H;
/** The camera: leaned 35° back from straight down (round 3, Joe: try ~35°), fixed on the disc's centre. */
export const TILT_LEAN_DEG = 35;
/** The leans Joe picks from (the angle sheet; three-tilt-check proves the bounds and sizes at each). */
export const TILT_LEAN_CHOICES = [25, 35, 45] as const;
/** The board tips up to this far about the screen's vertical as it turns (display only, eased; Joe: up to ~12°). */
export const TILT_TIP_MAX_DEG = 12;
/** How far the walnut table sits under the disc's face (world px), and the fall's drop length. */
const TABLE_DROP = 44;
/** The share of the sim's fall hold (TILT_X_FALL_HOLD ticks) the drop into the pit takes; the marble then grows in. */
const DROP_SHARE = 0.4;
/** The disc's colour multiplier (linear RGB): the lamp's light × this ≈ white on the 2D walnut image. */
const DISC_TINT: [number, number, number] = [0.56, 0.43, 0.33];
/** Side margin the disc and its ring keep inside the world's width once projected (world px). */
const FIT_MARGIN = 1;
/** The board's thickness under the face (the rim's brass side runs down to it; seen when the board tips). */
const RIM_SKIRT = 9;

/** The camera every frame draws with (fixed: the board tips, the camera does not move). */
export function tiltPose(leanDeg: number = TILT_LEAN_DEG): CameraPose {
  return topDownPose(W, H, { leanDeg });
}

/**
 * The lean this device draws with: TILT_LEAN_DEG, or for the angle pictures one of TILT_LEAN_CHOICES set by a capture
 * script (`window.__DUELZ_3D_LEAN__`; never set by the app).
 */
export function tiltLeanNow(): number {
  const asked = typeof window === "undefined" ? undefined : (window as unknown as { __DUELZ_3D_LEAN__?: unknown }).__DUELZ_3D_LEAN__;
  return (TILT_LEAN_CHOICES as readonly number[]).includes(asked as number) ? (asked as number) : TILT_LEAN_DEG;
}

/** Every point the board's outline reaches in the disc's frame (the rim's outer edge at the face and its top). */
function outline(R: number): Vec3[] {
  const out: Vec3[] = [];
  for (let a = 0; a < 48; a++) {
    const t = (a / 48) * Math.PI * 2;
    for (const h of [-RIM_SKIRT, TILT3D.rimH]) out.push([Math.cos(t) * (R + TILT3D.rimOut), h, Math.sin(t) * (R + TILT3D.rimOut)]);
  }
  return out;
}

/**
 * The zoom that fits a disc of radius R (its ring and dial included) inside the world's width under the angled camera
 * at the board's fullest tip: the 2D renderer's fill zoom, shrunk only as far as the perspective needs.
 */
export function tiltFitZoom(R: number, leanDeg: number = TILT_LEAN_DEG): number {
  const cam = cameraMatrices(tiltPose(leanDeg), W, H);
  let zoom = tiltFillZoom(R);
  const pts = outline(R);
  for (let k = 0; k < 8; k++) {
    let left = Infinity, right = -Infinity;
    for (const tipDeg of [-TILT_TIP_MAX_DEG, TILT_TIP_MAX_DEG]) {
      const tip = (tipDeg * Math.PI) / 180;
      for (const q of pts) {
        const p = project(cam, boardToScene(q, 0, zoom, tip));
        left = Math.min(left, p.x);
        right = Math.max(right, p.x);
      }
    }
    const over = Math.max(FIT_MARGIN - left, right - (W - FIT_MARGIN));
    if (over <= 0.05) break;
    zoom *= (W / 2 - FIT_MARGIN) / (W / 2 - FIT_MARGIN + over);
  }
  return zoom;
}

/**
 * A point in the disc's frame → the scene: turned by the disc's angle, scaled by the zoom, then tipped about the
 * screen's vertical through the disc's centre (the board groups' transforms, as a plain function for `at` and the check).
 */
export function boardToScene(p: Vec3, rot: number, zoom: number, tip = 0): Vec3 {
  const c = Math.cos(rot), s = Math.sin(rot);
  const x = zoom * (c * p[0] - s * p[2]);
  const y = zoom * p[1];
  const z = zoom * (s * p[0] + c * p[2]);
  const ct = Math.cos(tip), st = Math.sin(tip);
  return [W / 2 + x * ct - y * st, x * st + y * ct, H / 2 + z];
}

/** How much bigger than the world the table is (it reaches past the screen's edges at every lean). */
const TABLE_SPAN = 3.2;

/**
 * The raised brass rim round a disc of radius R (disc-frame px, before the zoom): a lathe that rises from the face just
 * inside the edge to a rounded flat top TILT3D.rimH above it, out to R + rimOut, and down the board's side to the
 * skirt, so a tipped board shows the brass edge's thickness.
 */
function rimGeometry(R: number): LatheGeometry {
  const h = TILT3D.rimH, o = TILT3D.rimOut;
  const profile: [number, number][] = [
    [R - 0.6, -0.2],
    [R - 0.4, h * 0.45],
    [R + 0.2, h * 0.82],
    [R + 1.2, h * 0.98],
    [R + 2.4, h],
    [R + o - 2.2, h],
    [R + o - 0.9, h * 0.94],
    [R + o - 0.1, h * 0.72],
    [R + o, h * 0.4],
    [R + o, -RIM_SKIRT + 1],
    [R + o - 1.2, -RIM_SKIRT],
    [R - 0.6, -RIM_SKIRT],
  ];
  // LatheGeometry turns (x, y) about y; the profile runs inside → out, so its faces point outward and up.
  return new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 128);
}

const basisM = new Matrix4();
/** Turns an object by a row-major 3 × 3 basis (tilt3dLayout's keyBasis). */
function setBasis(o: Object3D, b: readonly number[]): void {
  basisM.set(b[0]!, b[1]!, b[2]!, 0, b[3]!, b[4]!, b[5]!, 0, b[6]!, b[7]!, b[8]!, 0, 0, 0, 0, 1);
  o.quaternion.setFromRotationMatrix(basisM);
}

const dummy = new Object3D();
function place(mesh: InstancedMesh, i: number, p: Piece, lift = 0): void {
  dummy.position.set(p.at[0], p.at[1] + lift, p.at[2]);
  dummy.rotation.set(0, -p.turn, 0);
  dummy.scale.set(p.scale[0], p.scale[1], p.scale[2]);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

function instanced(prop: Prop, pieces: readonly Piece[], material?: Material | Material[], lift = 0): InstancedMesh {
  const mesh = new InstancedMesh(prop.geometry, material ?? prop.material, Math.max(1, pieces.length));
  mesh.count = pieces.length;
  pieces.forEach((p, i) => place(mesh, i, p, lift));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function tinted(material: Material | Material[], colour: string): Material | Material[] {
  const one = (m: Material) => {
    const c = m.clone() as MeshStandardMaterial;
    if (c.color) c.color = new Color(colour);
    return c as Material;
  };
  return Array.isArray(material) ? material.map(one) : one(material);
}

function tableTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const k = 2;
  const c = document.createElement("canvas");
  c.width = Math.round(W * 1.4 * k);
  c.height = Math.round(H * 1.4 * k);
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.scale(k, k);
  drawWalnutTable(ctx, W * 1.4, H * 1.4);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  // The table reaches TABLE_SPAN worlds across: the painted top mirrored round its middle copy (no seam in the grain).
  const r = TABLE_SPAN / 1.4;
  t.wrapS = t.wrapT = MirroredRepeatWrapping;
  t.repeat.set(r, r);
  t.offset.set(0.5 - 0.5 * r, 0.5 - 0.5 * r);
  t.anisotropy = 4;
  return t;
}

/**
 * The lamp's pool on the table: a warm brightening round the board falling off to a deep shade at the table's far
 * reaches (the 2D table's vignette, stretched over the bigger table). `warm` is the inner glow (additive), else the shade.
 */
function poolTexture(warm: boolean): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  if (warm) {
    g.addColorStop(0, "rgba(255,196,128,0.24)");
    g.addColorStop(0.4, "rgba(255,186,120,0.12)");
    g.addColorStop(0.7, "rgba(255,186,120,0)");
  } else {
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.28, "rgba(0,0,0,0.04)");
    g.addColorStop(0.5, "rgba(0,0,0,0.34)");
    g.addColorStop(0.78, "rgba(0,0,0,0.74)");
    g.addColorStop(1, "rgba(0,0,0,0.9)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function blobTexture(inner = 4 / 32, alpha = 0.55): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, inner * 32, 32, 32, 32);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** The 2D key's glow (rgba(255,236,170) from 0.7 to 0 over its radius), for an additive plane. */
function glowTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 32 * 0.13, 32, 32, 32);
  g.addColorStop(0, "rgba(255,236,170,0.55)");
  g.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** One of the 2D renderer's Strategy images as a texture (null in a check, with no document). */
function strategyTexture(name: "tilt-disc" | "tilt-disc-gloss"): Texture | null {
  if (typeof document === "undefined") return null;
  const t = new TextureLoader().load(strategyArtUrl(name));
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Marks a material to skip the stencilled openings (the pits' and cups' masks write 1): the disc's face and gloss. */
function stencilled<T extends Material>(m: T): T {
  m.stencilWrite = true;
  m.stencilRef = 1;
  m.stencilFunc = NotEqualStencilFunc;
  return m;
}

/** A mask that writes the stencil (no colour, no depth): drawn before the disc, so the disc leaves a hole. */
function maskMaterial(): MeshBasicMaterial {
  return new MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: ReplaceStencilOp });
}

/** A gate's lock: the bar in its key's colour with dark bands, and a keyhole plate on top in the bar's own plane. */
function gateMesh(p: Piece, colour: (typeof KEY_COLOURS)[number]): { mesh: Group; own: Material[] } {
  const body = new MeshStandardMaterial({ color: colour.body, emissive: new Color(colour.body), emissiveIntensity: 0.3, metalness: 0.7, roughness: 0.25 });
  const dark = new MeshStandardMaterial({ color: colour.dark, metalness: 0.5, roughness: 0.4 });
  const ink = new MeshBasicMaterial({ color: "#1A0F08" }); // design-lint-ignore: 3D game art (the keyhole's ink)
  const g = new Group();
  const horizontal = p.scale[0] > p.scale[2];
  const len = horizontal ? p.scale[0] : p.scale[2];
  const w = horizontal ? p.scale[2] : p.scale[0], h = TILT3D.gateH;
  const bar = new Mesh(new BoxGeometry(len - w, h, w), body);
  bar.position.y = h / 2;
  const caps = [-1, 1].map((sgn) => {
    const cap = new Mesh(new CylinderGeometry(w / 2, w / 2, h, 12), dark);
    cap.position.set((sgn * (len - w)) / 2, h / 2, 0);
    return cap;
  });
  const bands = [-0.25, 0.25].map((f) => {
    const band = new Mesh(new BoxGeometry(1.6, h * 0.98, w + 0.02), dark);
    band.position.set(f * len, h / 2, 0);
    return band;
  });
  const r = p.plate ?? TILT3D.gatePlateR;
  const plate = new Mesh(new CylinderGeometry(r, r, w, 24), body);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, h, 0);
  const rim = new Mesh(new CylinderGeometry(r + 0.01, r + 0.01, w * 0.6, 24, 1, true), dark);
  rim.rotation.x = Math.PI / 2;
  rim.position.copy(plate.position);
  const hole = new Mesh(new CylinderGeometry(1.1, 1.1, w + 0.04, 12), ink);
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, h + 0.8, 0);
  const slot = new Mesh(new BoxGeometry(0.9, 2.4, w + 0.04), ink);
  slot.position.set(0, h - 0.7, 0);
  for (const m of [bar, ...caps, ...bands, plate, rim, hole, slot]) {
    m.castShadow = m !== hole && m !== slot;
    m.receiveShadow = true;
    g.add(m);
  }
  g.position.set(p.at[0], 0, p.at[2]);
  if (!horizontal) g.rotation.y = Math.PI / 2;
  return { mesh: g, own: [body, dark, ink] };
}

interface Drop {
  tag: string;
  from: [number, number];
  to: [number, number];
  at: number;
}

class TiltView implements ThreeView<TiltState> {
  private readonly host;
  private readonly props: PropSet;
  /** Tips about the screen's vertical through the disc's centre; holds the turning board and the screen-fixed gloss. */
  private readonly tipper = new Group();
  private readonly board = new Group();
  private readonly mazeGroup = new Group();
  private readonly pickups = new Group();
  private readonly marbles = new Map<string, Mesh>();
  private readonly shadows = new Map<string, Mesh>();
  private readonly cups: Mesh[] = [];
  private readonly rig = rigMemory();
  private readonly disposeLights: () => void;
  private readonly gloss: Mesh | null = null;
  private rimMaterial: Material | Material[] | null = null;
  private rim: Mesh | null = null;
  private readonly glowTex = glowTexture();
  private maze: Maze | null = null;
  private keyMask = -1;
  private zoom = 1;
  private rot = 0;
  private tip = 0;
  private lastAngle: number | null = null;
  private lastNow = 0;
  private readonly lean = tiltLeanNow();
  private readonly cam: CameraMatrices = cameraMatrices(tiltPose(this.lean), W, H);
  private wallW: number = TILT3D.wallW;
  private falls = 0;
  private lastPos = new Map<string, [number, number]>();
  private drops: Drop[] = [];

  constructor(host: NonNullable<ReturnType<typeof createHost>>, props: PropSet) {
    this.host = host;
    this.props = props;
    const scene = host.scene;
    scene.background = new Color("#20140C"); // design-lint-ignore: 3D game art (the room behind the table)
    // A check builds the view on a host with no renderer (three-tilt-check): no lights, nothing drawn.
    this.disposeLights = host.renderer ? applyLighting(host.renderer, scene, "lamp", 900, { centre: [W / 2, 0, H / 2], half: 270, mapSize: 2048, radius: 5 }) : () => undefined;
    // The walnut table under the board (the 2D table's own painter, so the colours match), large enough to fill the
    // bands above and below the disc at every lean, with the lamp's soft pool baked in round the board (round 3: the
    // screen never feels empty). Unlit, so the pool and the grain read the same on every tier.
    const tex = tableTexture();
    const table = new Mesh(new PlaneGeometry(W * TABLE_SPAN, H * TABLE_SPAN), new MeshBasicMaterial({ color: tex ? 0xffffff : 0x2b1a10, map: tex, toneMapped: false }));
    table.rotation.x = -Math.PI / 2;
    table.position.set(W / 2, -TABLE_DROP, H / 2);
    scene.add(table);
    for (const warm of [false, true]) {
      const map = poolTexture(warm);
      if (!map) continue;
      // The pool is centred under the board and as wide as the screen's height reaches, so the bands above and below
      // the disc fall from the lamp's glow into shade.
      const size = H * (warm ? 1.5 : 2.1);
      const pool = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, blending: warm ? AdditiveBlending : NormalBlending }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(W / 2, -TABLE_DROP + (warm ? 0.3 : 0.2), H / 2);
      pool.renderOrder = warm ? -2 : -3;
      scene.add(pool);
    }
    // The board's real shadow on the table (full tier: a shadow catcher over the wood, darkening only where the lamp is
    // blocked, so it moves and stretches as the board tips).
    if (host.renderer?.shadowMap.enabled) {
      const catcher = new Mesh(new PlaneGeometry(W * 2, H * 2), new ShadowMaterial({ opacity: 0.55 }));
      catcher.rotation.x = -Math.PI / 2;
      catcher.position.set(W / 2, -TABLE_DROP + 0.4, H / 2);
      catcher.receiveShadow = true;
      catcher.name = "catcher";
      scene.add(catcher);
    }
    // The board's soft drop shadow on the table, away from the lamp (the 2D bed's shadow), screen-fixed.
    const drop = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: blobTexture(0.78, 0.8), transparent: true, depthWrite: false, toneMapped: false }));
    drop.name = "drop";
    drop.rotation.x = -Math.PI / 2;
    scene.add(drop);
    // The disc's fixed pointer at the top (the 2D renderer's gold triangle).
    const pointer = new Mesh(new ConeGeometry(6, 11, 3), new MeshStandardMaterial({ color: "#F2C75C", metalness: 1, roughness: 0.3 })); // design-lint-ignore: 3D game art (brass)
    // Its tip toward the disc (the 2D triangle points down at the rim).
    pointer.rotation.set(Math.PI / 2, 0, 0);
    pointer.scale.set(1, 1, 0.45);
    pointer.name = "pointer";
    pointer.castShadow = true;
    this.tipper.add(pointer);
    this.tipper.position.set(W / 2, 0, H / 2);
    scene.add(this.tipper);
    this.tipper.add(this.board);
    const disc = props.get("disc");
    if (disc) {
      // Today's 2D walnut (the same image the 2D renderer lays on), lit: a lacquered face with a clear coat. The colour
      // multiplier takes back what the lamp's warm light adds, so the lit face reads the 2D disc's own colour
      // (measured on the full tier: 2D (93, 47, 22) at the disc's lower left, 3D within a few levels of it).
      const map = strategyTexture("tilt-disc");
      // The light tier (software GL) draws the image unlit, exactly the 2D face: the disc is the largest surface, and
      // lighting it per pixel on the CPU cost ~10 fps.
      const mat = host.software
        ? stencilled(new MeshBasicMaterial({ color: 0xffffff, map }))
        : stencilled(new MeshPhysicalMaterial({ color: new Color().setRGB(...DISC_TINT, LinearSRGBColorSpace), map, roughness: 0.62, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: 0.35 }));
      // The face is one-sided: three.js casts a shadow from a material's back side by default, so the board would cast
      // none on the table. Both sides cast.
      mat.shadowSide = DoubleSide;
      const mesh = new Mesh(disc.geometry, mat);
      mesh.name = "disc";
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.userData["own"] = [mat];
      this.board.add(mesh);
      // The lacquer's lamp reflection (the 2D renderer's gloss image), screen-fixed over the face as the disc turns.
      // (Full tier only: on software GL a second textured pass over the whole disc costs ~8 fps.)
      const glossMap = host.software ? null : strategyTexture("tilt-disc-gloss");
      if (glossMap) {
        const g = new Mesh(new CircleGeometry(1, 96).rotateX(-Math.PI / 2), stencilled(new MeshBasicMaterial({ map: glossMap, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 })));
        g.renderOrder = 1;
        g.position.y = 0.15;
        this.tipper.add(g);
        this.gloss = g;
      }
    }
    // The raised brass rim (a lathe built per maze in buildMaze, in the ring prop's brass).
    this.rimMaterial = props.get("ring")?.material ?? null;
    this.board.add(this.mazeGroup, this.pickups);
    // The rim's dial (the 2D renderer's 48 brass notches, a long one every fourth), turning with the disc.
    const tick = props.get("wall");
    if (tick) {
      const dial = new InstancedMesh(tick.geometry, new MeshStandardMaterial({ color: "#FFE296", metalness: 1, roughness: 0.35 }), 48); // design-lint-ignore: 3D game art (brass)
      dial.name = "dial";
      dial.frustumCulled = false;
      dial.castShadow = true;
      dial.userData["own"] = [dial.material as Material];
      this.board.add(dial);
    }
    const shadowTex = blobTexture();
    for (const [tag, colour] of [["blue", TILT_MARBLE_BLUE], ["amber", TILT_MARBLE_AMBER]] as const) {
      const marble = props.get("marble");
      if (!marble) continue;
      // Glass: a deep-coloured body under a mirror-smooth clear coat that reflects the room (the environment map) and
      // the lamp (a sharp highlight upper left), with a faint inner glow so the colour holds in the shade.
      const mat = new MeshPhysicalMaterial({
        color: new Color(colour),
        roughness: 0.15,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        ior: 1.52,
        specularIntensity: 1,
        envMapIntensity: 1.8,
        emissive: new Color(colour),
        emissiveIntensity: 0.12,
      });
      const mesh = new Mesh(marble.geometry, mat);
      mesh.name = `marble-${tag}`;
      mesh.visible = false;
      mesh.castShadow = true;
      mesh.userData["own"] = [mat];
      this.board.add(mesh);
      this.marbles.set(tag, mesh);
      // The blob shadow stands in for the shadow map in the light tier only.
      const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, color: shadowTex ? 0xffffff : 0x000000, opacity: shadowTex ? 1 : 0.3 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.renderOrder = 2;
      shadow.visible = false;
      this.board.add(shadow);
      this.shadows.set(tag, shadow);
    }
  }

  private get shadowMapped(): boolean {
    return !!this.host.renderer?.shadowMap.enabled;
  }

  private clear(group: Group): void {
    for (const child of [...group.children]) {
      group.remove(child);
      const mesh = child as Mesh;
      if ((mesh as unknown as InstancedMesh).isInstancedMesh) (mesh as unknown as InstancedMesh).dispose();
      const own = (mesh.userData as { own?: Material[] }).own;
      own?.forEach((m) => m.dispose());
      child.traverse((o) => {
        const g = (o as Mesh).geometry;
        if (g && (o.userData as { ownGeometry?: boolean }).ownGeometry) g.dispose();
      });
    }
  }

  private buildMaze(m: Maze): void {
    this.clear(this.mazeGroup);
    this.maze = m;
    const R = discRadiusX(m, true);
    this.zoom = tiltFitZoom(R, this.lean);
    this.wallW = wallWidthFor(this.zoom);
    const disc = this.board.getObjectByName("disc");
    disc?.scale.set(R, R, R);
    this.gloss?.scale.setScalar(R * this.zoom);
    const dial = this.board.getObjectByName("dial") as InstancedMesh | undefined;
    if (dial) {
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const long = k % 4 === 0;
        // Engraved on the rim's flat top (the 2D renderer's 48 notches, a long one every fourth).
        const r0 = R + 3.2, r1 = R + (long ? 8.6 : 6.6);
        dummy.position.set(Math.cos(a) * (r0 + r1) / 2, TILT3D.rimH - 0.35, Math.sin(a) * (r0 + r1) / 2);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.set(r1 - r0, 0.08, long ? 1.6 : 1);
        dummy.updateMatrix();
        dial.setMatrixAt(k, dummy.matrix);
      }
      dial.instanceMatrix.needsUpdate = true;
    }
    if (this.rim) {
      this.board.remove(this.rim);
      this.rim.geometry.dispose();
      this.rim = null;
    }
    if (this.rimMaterial) {
      this.rim = new Mesh(rimGeometry(R), this.rimMaterial);
      this.rim.name = "rim";
      this.rim.castShadow = true;
      this.rim.receiveShadow = true;
      this.board.add(this.rim);
    }
    const wall = this.props.get("wall");
    if (wall) this.mazeGroup.add(instanced(wall, wallPieces(m, this.wallW)));
    const ice = this.props.get("ice");
    if (ice) {
      const mesh = instanced(ice, icePieces(m));
      mesh.renderOrder = 3;
      mesh.castShadow = false;
      this.mazeGroup.add(mesh);
    }
    // The openings first (stencil only, before the disc), then the pits' walls and floor and the cups' bowls, drawn
    // into the disc's holes.
    const pit = this.props.get("pit");
    const pits = pitPieces(m);
    if (pit && pits.length) {
      const mask = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), maskMaterial(), pits.length);
      pits.forEach((p, i) => place(mask, i, { ...p, scale: [p.scale[0], 1, p.scale[2]] }, 0.01));
      mask.renderOrder = -1;
      mask.userData["own"] = [mask.material as Material];
      this.mazeGroup.add(mask);
      const mesh = instanced(pit, pits);
      mesh.castShadow = false;
      this.mazeGroup.add(mesh);
    }
    this.cups.length = 0;
    const cup = this.props.get("cup");
    if (cup) {
      const add = (exit: number, dir: number, tag: string, colour: string) => {
        const p = cupPiece(m, exit, dir, tag);
        // The brass lip stays brass; the glass bowl takes its marble's colour, deepened (the 2D cup's coloured ring
        // round a dark well), so an empty cup never reads as a marble.
        const bowl = (x: Material) => {
          const b = tinted(x, colour) as MeshStandardMaterial;
          b.color.multiplyScalar(0.22);
          b.roughness = 0.7;
          b.envMapIntensity = 0.25;
          return b as Material;
        };
        const mat = Array.isArray(cup.material) ? cup.material.map((x, i) => (i === 0 ? x : bowl(x))) : bowl(cup.material);
        const mesh = new Mesh(cup.geometry, mat);
        mesh.position.set(p.at[0], 0, p.at[2]);
        mesh.scale.set(...p.scale);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        const shared = Array.isArray(cup.material) ? cup.material : [cup.material];
        mesh.userData["own"] = (Array.isArray(mat) ? mat : [mat]).filter((x) => !shared.includes(x));
        mesh.userData["tag"] = tag;
        this.mazeGroup.add(mesh);
        this.cups.push(mesh);
        // The well's dark floor at the bowl's bottom (the 2D cup's dark centre): seen through the opening, it sits a
        // little off the rim's centre as the camera leans, which reads as depth.
        const well = new Mesh(new CircleGeometry(0.42, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x140a04, transparent: true, opacity: 0.6, depthWrite: false }));
        well.position.set(p.at[0], -0.5 * p.scale[1], p.at[2]);
        well.scale.set(p.scale[0], 1, p.scale[2]);
        well.renderOrder = 1;
        well.userData["own"] = [well.material as Material];
        well.userData["ownGeometry"] = true;
        well.userData["cupWell"] = tag;
        this.mazeGroup.add(well);
        // The bowl's opening (tilt.py: radius 0.8 of the lip), cut out of the disc so the cup is sunk into it.
        const hole = new Mesh(new CircleGeometry(0.8, 40).rotateX(-Math.PI / 2), maskMaterial());
        hole.position.set(p.at[0], 0.01, p.at[2]);
        hole.scale.set(p.scale[0], 1, p.scale[2]);
        hole.renderOrder = -1;
        hole.userData["own"] = [hole.material as Material];
        hole.userData["ownGeometry"] = true;
        this.mazeGroup.add(hole);
      };
      add(m.exit, m.exitDir, "blue", TILT_MARBLE_BLUE);
      if ((m.exit2 ?? -1) >= 0) add(m.exit2!, m.exitDir2!, "amber", TILT_MARBLE_AMBER);
    }
    this.keyMask = -1;
    this.drops = [];
    this.lastPos.clear();
  }

  private buildPickups(m: Maze, state: Readonly<TiltState>): void {
    this.clear(this.pickups);
    this.keyMask = state.keysGot ?? 0;
    const key = this.props.get("key");
    if (key) {
      for (const p of keyPieces(m, state, this.rot, this.lean)) {
        const colour = KEY_COLOURS[Number(p.tag) % KEY_COLOURS.length]!;
        const mat = tinted(key.material, colour.body);
        for (const x of Array.isArray(mat) ? mat : [mat]) {
          const std = x as MeshStandardMaterial;
          if (std.emissive) {
            std.emissive = new Color(colour.body);
            std.emissiveIntensity = 0.25;
          }
        }
        const mesh = new Mesh(key.geometry, mat);
        mesh.position.set(...p.at);
        mesh.scale.set(...p.scale);
        setBasis(mesh, p.basis!);
        mesh.castShadow = true;
        mesh.userData["own"] = Array.isArray(mat) ? mat : [mat];
        mesh.userData["key"] = true;
        this.pickups.add(mesh);
        // The 2D key's warm glow on the face round it (light, not a piece: it never collides).
        if (this.glowTex) {
          const r = 1.5 * 0.54 * (m.cs / FP);
          const glow = new Mesh(new PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: this.glowTex, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
          glow.position.set(p.at[0], 0.2, p.at[2]);
          glow.renderOrder = 2;
          glow.userData["own"] = [glow.material as Material];
          glow.userData["ownGeometry"] = true;
          this.pickups.add(glow);
        }
      }
    }
    for (const p of gatePieces(m, state, this.wallW)) {
      const colour = KEY_COLOURS[Number(p.tag) % KEY_COLOURS.length]!;
      const { mesh, own } = gateMesh(p, colour);
      mesh.userData["own"] = own;
      mesh.traverse((o) => (o.userData["ownGeometry"] = true));
      this.pickups.add(mesh);
    }
  }

  /** The marbles, their shadows and any drop into a pit (display only: from where the marble was to the pit's centre). */
  private placeMarbles(m: Maze, state: Readonly<TiltState>, now: number): void {
    const falls = state.falls ?? 0;
    const balls: { tag: string; x: number; y: number; home: boolean }[] = [{ tag: "blue", x: state.x, y: state.y, home: !!state.aHome }];
    if (state.b) balls.push({ tag: "amber", x: state.b.x, y: state.b.y, home: !!state.bHome });
    if (falls > this.falls) {
      const pits = pitPieces(m);
      for (const ball of balls) {
        const was = this.lastPos.get(ball.tag);
        if (!was || pits.length === 0) continue;
        const p = marblePiece(m, ball.x, ball.y, ball.tag);
        if (Math.hypot(p.at[0] - was[0], p.at[2] - was[1]) < m.cs / FP / 2) continue;
        const pit = pits.reduce((a, b) => (Math.hypot(b.at[0] - was[0], b.at[2] - was[1]) < Math.hypot(a.at[0] - was[0], a.at[2] - was[1]) ? b : a));
        this.drops.push({ tag: ball.tag, from: was, to: [pit.at[0], pit.at[2]], at: now });
      }
    }
    this.falls = falls;
    const done = state.ended === 1 && state.mazes >= state.list.length;
    const blobs = !this.shadowMapped;
    for (const ball of balls) {
      const mesh = this.marbles.get(ball.tag)!;
      const shadow = this.shadows.get(ball.tag)!;
      const p = marblePiece(m, ball.x, ball.y, ball.tag);
      const r = p.scale[0];
      this.lastPos.set(ball.tag, [p.at[0], p.at[2]]);
      mesh.visible = !done;
      shadow.visible = blobs && !done && !ball.home;
      mesh.scale.set(r, r, r);
      if (ball.home) {
        // In its cup, sunk into the bowl.
        const cup = this.cups.find((c) => c.userData["tag"] === ball.tag);
        if (cup) mesh.position.set(cup.position.x, r * 0.35, cup.position.z);
        // A filled cup lights in its marble's colour (the 2D cup's crisp ring): the dark well goes.
        for (const o of this.mazeGroup.children) if (o.userData["cupWell"] === ball.tag) o.visible = false;
        continue;
      }
      const drop = this.drops.find((d) => d.tag === ball.tag);
      const hold = ball.tag === "blue" ? state.holdA : state.holdB;
      const holdLeft = (hold ?? 0) - state.tick;
      // The drop runs on the sim's own hold (its first DROP_SHARE), so it ends exactly where the 2D renderer starts
        // fading the marble in at its start, and every picture at a given tick shows the same moment.
      const u = holdLeft > 0 ? (TILT_X_FALL_HOLD - holdLeft) / (TILT_X_FALL_HOLD * DROP_SHARE) : 1;
      if (drop && u < 1) {
        // Rolls to the pit's centre and sinks below the face, then reappears at its start for the rest of the hold.
        const e = Math.min(1, u * 4);
        const x = drop.from[0] + (drop.to[0] - drop.from[0]) * e;
        const z = drop.from[1] + (drop.to[1] - drop.from[1]) * e;
        const sink = u < 0.2 ? 0 : ((u - 0.2) / 0.8) ** 1.3 * (TILT3D.pitDepth + 2 * r);
        mesh.position.set(x, r - sink, z);
        shadow.visible = false;
        continue;
      }
      this.drops = this.drops.filter((d) => d.tag !== ball.tag);
      mesh.position.set(p.at[0], r, p.at[2]);
      // Rolling: the marble turns about the axis across its motion (display only).
      const v = ball.tag === "blue" ? [state.vx, state.vy] : [0, 0];
      mesh.rotation.x += (v[1]! / FP) / Math.max(1, r) * 0.5;
      mesh.rotation.z -= (v[0]! / FP) / Math.max(1, r) * 0.5;
      // Fading in at the start after a fall (the 2D renderer's hold alpha), by scale: no transparent glass sorting.
      if (holdLeft > 0) {
        // Grows in over the rest of the hold (the 2D renderer's fade from 0.25, by scale: no transparent glass sorting).
        const k = 0.25 + 0.75 * Math.max(0, 1 - holdLeft / (TILT_X_FALL_HOLD * (1 - DROP_SHARE)));
        mesh.scale.set(r * k, r * k, r * k);
        mesh.position.y = r * k;
      }
      shadow.position.set(p.at[0] + r * 0.35, 0.3, p.at[2] + r * 0.3);
      shadow.scale.set(r * 2.6, r * 2.6, 1);
    }
    if (!state.b) {
      this.marbles.get("amber")!.visible = false;
      this.shadows.get("amber")!.visible = false;
    }
  }

  draw(state: Readonly<TiltState>, size: CanvasSize, ratio: number, now: number): void {
    const m = mazeOf(state);
    if (m !== this.maze) this.buildMaze(m);
    const rot = (state.angle / 65536) * Math.PI * 2;
    this.rot = rot;
    if ((state.keysGot ?? 0) !== this.keyMask) this.buildPickups(m, state);
    // Keys stay at the 2D key's slant on the screen as the disc turns, raised to face the camera (keyBasis).
    const kb = keyBasis(rot, this.lean);
    for (const child of this.pickups.children) if (child.userData["key"]) setBasis(child, kb);
    const dt = this.lastNow ? Math.min(100, now - this.lastNow) : 16;
    this.lastNow = now;
    const dAngle = this.lastAngle === null ? 0 : state.angle - this.lastAngle;
    this.lastAngle = state.angle;
    // The board tips toward the side it is turning down (display only, eased over ~0.18 s).
    const steer = Math.max(-1, Math.min(1, dAngle / Math.max(1, dt) / 40));
    this.tip = (ease(this.rig, "tip", -steer * TILT_TIP_MAX_DEG, dt, 180) * Math.PI) / 180;
    this.tipper.rotation.set(0, 0, this.tip);
    this.board.rotation.set(0, -rot, 0);
    this.board.scale.setScalar(this.zoom);
    const R = discRadiusX(m, true);
    const drop = this.host.scene.getObjectByName("drop");
    if (drop) {
      // The light tier's soft blob in place of the real shadow (no shadow map there).
      drop.visible = !this.shadowMapped;
      const d = (R + 34) * 2 * this.zoom;
      drop.position.set(W / 2 + 14 + this.tip * 120, -TABLE_DROP + 0.5, H / 2 + 18);
      drop.scale.set(d, d, 1);
    }
    const pointer = this.tipper.getObjectByName("pointer");
    pointer?.position.set(0, (TILT3D.rimH + 3) * this.zoom, -(R + TILT3D.rimOut + 6) * this.zoom);
    this.placeMarbles(m, state, now);
    // Software GL (headless Chromium, a broken driver): the light tier's materials (lighting.ts).
    if (this.host.software) liteMaterials(this.host.scene);
    this.host.setCamera(this.cam);
    this.host.render(size.width, size.height, ratio);
  }

  /** A maze-centred point (h above the face) → world px, through the camera and the board's tip this frame. */
  at = (x: number, y: number, h = 0): { x: number; y: number } => {
    const p = project(this.cam, boardToScene([x, h, y], this.rot, this.zoom, this.tip));
    return { x: p.x, y: p.y };
  };

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<TiltState>, size: CanvasSize): void {
    drawTiltOverlay(ctx, state as TiltState, size, { rot: this.rot, zoom: this.zoom, at: (x, y) => this.at(x, y, (mazeOf(state).br / FP)) });
  }

  dispose(): void {
    this.clear(this.mazeGroup);
    this.clear(this.pickups);
    this.disposeLights();
    this.host.dispose();
  }
}

/** The view on a given host and props (three-tilt-check builds one with no renderer to prove it only reads the state). */
export function tiltViewOn(host: NonNullable<ReturnType<typeof createHost>>, props: PropSet): ThreeView<TiltState> & { at: TiltView["at"] } {
  return new TiltView(host, props);
}

export const threeView: ThreeViewModule<TiltState> = {
  supports: (state) => !!state.big,
  preload: () => loadProps(TILT_3D_URL).then(
    () => undefined,
    () => undefined,
  ),
  async create(canvas, state, onLost) {
    if (!state.big) return null;
    const props = await loadProps(TILT_3D_URL);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new TiltView(host, props);
  },
};
