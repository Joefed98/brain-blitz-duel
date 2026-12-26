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
  RingGeometry,
  LatheGeometry,
  MirroredRepeatWrapping,
  BackSide,
  Float32BufferAttribute,
  DoubleSide,
  Matrix4,
  ShadowMaterial,
  Vector2,
  LinearSRGBColorSpace,
  ReplaceStencilOp,
  SRGBColorSpace,
  TextureLoader,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { strategyArtUrl } from "@/lib/arcade/strategyArt";
import { TILT_LEAN_R, TILT_X_FALL_HOLD, TILT_X_H, TILT_X_W, type Maze, type TiltState } from "@/lib/arcade/tilt";
import { KEY_COLOURS, TILT_LEAN_DISC_LIFT, TILT_LEAN_TABLE_LIFT, TILT_MARBLE_AMBER, TILT_MARBLE_BLUE, discRadiusX, drawTiltOverlay, drawWalnutTable, tiltFillZoom } from "@/lib/arcade/tiltArt.renderer";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type Prop, type PropSet } from "../loader";
import { cameraMatrices, project, topDownPose, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";
import { ease, rigMemory } from "../rig";
import type { ThreeView, ThreeViewModule } from "../view";
import { TILT_3D_URL } from "./tilt3d.data";
import { TILT3D, cupPiece, gatePieces, icePieces, keyBasis, keyPieces, marblePiece, mazeOf, pitLipPieces, pitPieces, platePieces, wallPieces, wallWidthFor, type Piece } from "./tilt3dLayout";

const FP = 256;
const W = TILT_X_W;
const H = TILT_X_H;
/** The camera: leaned 35° back from straight down (Joe's pick, 14 Dec 2026 15:44), fixed on the disc's centre. */
export const TILT_LEAN_DEG = 35;
/** The board tips up to this far about the screen's vertical as it turns (display only, eased; Joe: up to ~12°). */
export const TILT_TIP_MAX_DEG = 12;
/** How far the walnut table sits under the disc's face (world px), and the fall's drop length. */
const TABLE_DROP = 44;
/** The share of the sim's fall hold (TILT_X_FALL_HOLD ticks) the drop into the pit takes; the marble then grows in. */
const DROP_SHARE = 0.4;
/** The disc's colour multiplier (linear RGB): the lamp's light × this ≈ white on the 2D walnut image. */
const DISC_TINT: [number, number, number] = [0.56, 0.43, 0.33];
/**
 * tiltRev 14's warm wood (Joe's review of #762: the table in the mockup's warm orange wood): the walnut's own grain lifted
 * to the gallery's honey and orange, measured on its frames (the table 3.2× today's walnut, the disc's face 2.08×).
 */
/** Side margin the disc and its ring keep inside the world's width once projected (world px). */
const FIT_MARGIN = 1;
/** The board's thickness under the face (the rim's brass side runs down to it; seen when the board tips). */
const RIM_SKIRT = 9;

/** The camera every frame draws with (fixed: the board tips, the camera does not move). */
export function tiltPose(leanDeg: number = TILT_LEAN_DEG): CameraPose {
  return topDownPose(W, H, { leanDeg });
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
export function tiltFitZoom(R: number, leanDeg: number = TILT_LEAN_DEG, margin: number = FIT_MARGIN, tipMaxDeg: number = TILT_TIP_MAX_DEG, grow = false): number {
  const cam = cameraMatrices(tiltPose(leanDeg), W, H);
  let zoom = tiltFillZoom(R);
  const pts = outline(R);
  for (let k = 0; k < 8; k++) {
    let left = Infinity, right = -Infinity;
    for (const tipDeg of [-tipMaxDeg, tipMaxDeg]) {
      const tip = (tipDeg * Math.PI) / 180;
      for (const q of pts) {
        const p = project(cam, boardToScene(q, 0, zoom, tip));
        left = Math.min(left, p.x);
        right = Math.max(right, p.x);
      }
    }
    const over = Math.max(margin - left, right - (W - margin));
    // `grow` (the bleed past a narrow world box): the disc also grows to the margin, not only shrinks to it.
    if (grow ? Math.abs(over) <= 0.05 : over <= 0.05) break;
    zoom *= (W / 2 - margin) / (W / 2 - margin + over);
  }
  return zoom;
}

/**
 * tiltRev 14 (the Strategy redesign build; the signed gallery's round 4, direction A): the camera 21° from straight down,
 * the disc fitted to the world's width less 6 screen px each side (6.8 world px), and the board leaning up to 6.5° on
 * each axis with the pad (display only; the sim's pull is the lean itself).
 */
export const TILT_LEAN_CAMERA_DEG = 21;
export const TILT_LEAN_TABLE_DEG = 6.5;
export const TILT_LEAN_FIT_MARGIN = 6.8;

/**
 * A point in the disc's frame → the scene: turned by the disc's angle, scaled by the zoom, then tipped about the
 * screen's vertical through the disc's centre (the board groups' transforms, as a plain function for `at` and the check).
 */
export function boardToScene(p: Vec3, rot: number, zoom: number, tip = 0, pitch = 0): Vec3 {
  const c = Math.cos(rot), s = Math.sin(rot);
  const x = zoom * (c * p[0] - s * p[2]);
  const y = zoom * p[1];
  const z = zoom * (s * p[0] + c * p[2]);
  const ct = Math.cos(tip), st = Math.sin(tip);
  const x1 = x * ct - y * st, y1 = x * st + y * ct;
  if (pitch === 0) return [W / 2 + x1, y1, H / 2 + z];
  // tiltRev 14: the board's second axis (the tipper's rotation.x after its rotation.z, three.js's XYZ order).
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [W / 2 + x1, y1 * cp - z * sp, H / 2 + y1 * sp + z * cp];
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
 * The table's plane with the lamp's pool in its vertex colours (one pass, no extra layer: software GL pays per pixel):
 * a warm brightening round the board falling off to deep shade at the table's far reaches, an ellipse following the
 * screen's shape (the 2D table's vignette, stretched over the bigger table).
 */
function tableGeometry(): PlaneGeometry {
  const g = new PlaneGeometry(W * TABLE_SPAN, H * TABLE_SPAN, 48, 48);
  const pos = g.getAttribute("position");
  const colours = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    // Distance from the board's centre in screen-shaped units (1 = the world's half-height).
    const d = Math.hypot(pos.getX(i) / (H * 0.62), pos.getY(i) / (H * 0.78));
    const shade = d < 0.45 ? 1 : Math.max(0.1, 1 - 0.9 * Math.min(1, (d - 0.45) / 1.05) ** 0.8);
    const warm = Math.max(0, 1 - d / 0.95) * 0.22;
    colours[i * 3] = shade * (1 + warm);
    colours[i * 3 + 1] = shade * (1 + warm * 0.8);
    colours[i * 3 + 2] = shade * (1 + warm * 0.5);
  }
  g.setAttribute("color", new Float32BufferAttribute(colours, 3));
  return g;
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

/** What the pickups were built for: the keys and gates, and tiltRev 15's plates. */
const pickupMask = (state: Readonly<TiltState>): number => (state.keysGot ?? 0) | ((state.plateLock ?? 0) << 8) | ((state.plateDown ?? 0) << 16);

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
  private readonly keyEdge = new MeshBasicMaterial({ color: "#0E0703", side: BackSide }); // design-lint-ignore: 3D game art (the key's dark edge)
  private maze: Maze | null = null;
  private keyMask = -1;
  private zoom = 1;
  /** World px the 3D canvas runs past each side of the world box (the stage's bleed on a narrow phone; 0 otherwise). */
  private fitExtra = 0;
  private rot = 0;
  private tip = 0;
  private pitch = 0;
  private lastAngle: number | null = null;
  private lastNow = 0;
  private lean = TILT_LEAN_DEG;
  private cam: CameraMatrices = cameraMatrices(tiltPose(this.lean), W, H);
  /** tiltRev 14: the leaned table's camera and fit (set from the first state drawn). */
  private leaned = false;
  private table: Mesh | null = null;
  private discMat: MeshBasicMaterial | MeshPhysicalMaterial | null = null;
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
    // Anisotropic filtering is cheap on a GPU and dear on software GL (the light tier samples on the CPU).
    if (tex && host.software) tex.anisotropy = 1;
    const table = new Mesh(tableGeometry(), new MeshBasicMaterial({ color: tex ? 0xffffff : 0x2b1a10, map: tex, vertexColors: true, toneMapped: false }));
    this.table = table;
    table.rotation.x = -Math.PI / 2;
    table.position.set(W / 2, -TABLE_DROP, H / 2);
    scene.add(table);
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
      if (map && host.software) map.anisotropy = 1;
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
      this.discMat = mat as MeshBasicMaterial | MeshPhysicalMaterial;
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
    // tiltRev 14 on a narrow phone (375 × 667): the disc fills the screen's width (the bleed), as the gallery's does.
    this.zoom = this.leaned ? tiltFitZoom(R, this.lean, TILT_LEAN_FIT_MARGIN - this.fitExtra, TILT_LEAN_TABLE_DEG, this.fitExtra > 0) : tiltFitZoom(R, this.lean);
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
      // The lit brass lip round each hole (round 4): four bars in the walls' brass under their bright gold top, so a
      // pit reads at a glance as a ringed black hole (the 2D renderer's black square).
      const brass = this.props.get("wall");
      if (brass) {
        const bars: Piece[] = [];
        for (const lip of pitLipPieces(m)) {
          const a = lip.scale[0] / 2, b = pits[0]!.scale[0] / 2, w = a - b, mid = (a + b) / 2, h = lip.scale[1];
          const [x, , z] = lip.at;
          bars.push(
            { prop: "wall", at: [x, 0, z - mid], scale: [2 * a, h, w], turn: 0, bound: null },
            { prop: "wall", at: [x, 0, z + mid], scale: [2 * a, h, w], turn: 0, bound: null },
            { prop: "wall", at: [x - mid, 0, z], scale: [w, h, 2 * b], turn: 0, bound: null },
            { prop: "wall", at: [x + mid, 0, z], scale: [w, h, 2 * b], turn: 0, bound: null },
          );
        }
        const lips = instanced(brass, bars);
        lips.castShadow = false;
        this.mazeGroup.add(lips);
      }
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
    this.keyMask = pickupMask(state);
    // tiltRev 15: the pressure plates, drawn plainly (Codex builds the look): the dish at the sim's rim, its gate's marks.
    for (const p of platePieces(m, state, this.wallW)) {
      const colour = KEY_COLOURS[p.colour % KEY_COLOURS.length]!;
      const flat = (geometry: BufferGeometry, tone: string, opacity: number, y: number, x: number, z: number) => {
        const mat = new MeshBasicMaterial({ color: tone, transparent: opacity < 1, opacity });
        const mesh = new Mesh(geometry, mat);
        mesh.position.set(x, y, z);
        mesh.userData["own"] = [mat];
        mesh.userData["ownGeometry"] = true;
        this.pickups.add(mesh);
      };
      const line = p.gate === "locked" ? "#8C8478" : colour.body; // design-lint-ignore: 3D game art
      flat(new CircleGeometry(p.rim - 1.8, 32).rotateX(-Math.PI / 2), p.down && p.gate !== "locked" ? colour.body : "#140A04", p.down && p.gate !== "locked" ? 0.9 : 0.55, 0.9, p.x, p.y); // design-lint-ignore: 3D game art
      flat(new RingGeometry(p.rim - 2, p.rim, 40).rotateX(-Math.PI / 2), line, 1, 1, p.x, p.y);
      if (p.gate === "shut") continue;
      const across = p.edge.scale[0] > p.edge.scale[2];
      const len = across ? p.edge.scale[0] : p.edge.scale[2];
      // Held open: three dashes across the gateway. Locked open: its two ends only.
      for (const f of p.gate === "held" ? [-0.42, 0, 0.42] : [-0.44, 0.44]) {
        const part = len * (p.gate === "held" ? 0.16 : 0.12);
        flat(new BoxGeometry(across ? part : 2.4, 0.6, across ? 2.4 : part), colour.lit, 1, 0.8, p.edge.at[0] + (across ? f * len : 0), p.edge.at[2] + (across ? 0 : f * len));
      }
    }
    const key = this.props.get("key");
    if (key) {
      for (const p of keyPieces(m, state, this.rot, this.lean)) {
        const colour = KEY_COLOURS[Number(p.tag) % KEY_COLOURS.length]!;
        // Bright polished gold (round 4, Joe: the key must stand out, not sit in a glow): full metal, low roughness,
        // a strong room reflection and a lift of its light colour so it reads gold in the shade too.
        const mat = tinted(key.material, colour.body);
        for (const x of Array.isArray(mat) ? mat : [mat]) {
          const std = x as MeshStandardMaterial;
          std.metalness = 0.85;
          std.roughness = 0.26;
          std.envMapIntensity = 2.2;
          if (std.emissive) {
            std.emissive = new Color(colour.body);
            std.emissiveIntensity = 0.75;
          }
        }
        const mesh = new Mesh(key.geometry, mat);
        mesh.position.set(...p.at);
        mesh.scale.set(p.scale[0], p.scale[1], p.scale[2] * TILT3D.keyGoldWidth);
        setBasis(mesh, p.basis!);
        mesh.castShadow = true;
        mesh.userData["own"] = Array.isArray(mat) ? mat : [mat];
        mesh.userData["key"] = true;
        this.pickups.add(mesh);
        // Its dark edge: the key's own shape drawn a little bigger behind it from the inside (back faces only), so the
        // gold has a crisp outline against the walnut. Inside the key's catch square (three-tilt-check, keyOutline).
        const edge = new Mesh(key.geometry, this.keyEdge);
        const [ex, ey, ez] = TILT3D.keyOutline;
        edge.scale.set(ex, ey, ez / TILT3D.keyGoldWidth);
        edge.renderOrder = 1;
        mesh.add(edge);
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
    if (!!state.lean !== this.leaned) {
      // tiltRev 14: direction A's camera and fit; the maze is rebuilt at the new zoom.
      this.leaned = !!state.lean;
      this.lean = this.leaned ? TILT_LEAN_CAMERA_DEG : TILT_LEAN_DEG;
      this.cam = cameraMatrices(tiltPose(this.lean), W, H);
      this.maze = null;
      // tiltRev 14's warm wood: the table and the disc's face lifted to the gallery's colours (13's walnut otherwise).
      const lift = (k: number) => (this.leaned ? k : 1);
      const tm = this.table?.material as MeshBasicMaterial | undefined;
      if (tm?.map) tm.color.setRGB(lift(TILT_LEAN_TABLE_LIFT), lift(TILT_LEAN_TABLE_LIFT), lift(TILT_LEAN_TABLE_LIFT), LinearSRGBColorSpace);
      if (this.discMat) {
        const base = this.discMat instanceof MeshPhysicalMaterial ? DISC_TINT : ([1, 1, 1] as const);
        this.discMat.color.setRGB(base[0] * lift(TILT_LEAN_DISC_LIFT), base[1] * lift(TILT_LEAN_DISC_LIFT), base[2] * lift(TILT_LEAN_DISC_LIFT), LinearSRGBColorSpace);
      }
    }
    if (this.leaned) {
      const el = this.host.renderer?.domElement;
      const bleed = Math.min(Number(el?.dataset["bleedL"] ?? 0) || 0, Number(el?.dataset["bleedR"] ?? 0) || 0);
      const extra = Math.round(((bleed * W) / Math.max(1, size.width)) * 10) / 10;
      if (extra !== this.fitExtra) {
        this.fitExtra = extra;
        this.maze = null;
      }
    }
    if (m !== this.maze) this.buildMaze(m);
    const rot = (state.angle / 65536) * Math.PI * 2;
    this.rot = rot;
    if (pickupMask(state) !== this.keyMask) this.buildPickups(m, state);
    // Keys stay at the 2D key's slant on the screen as the disc turns, raised to face the camera (keyBasis).
    const kb = keyBasis(rot, this.lean);
    for (const child of this.pickups.children) if (child.userData["key"]) setBasis(child, kb);
    const dt = this.lastNow ? Math.min(100, now - this.lastNow) : 16;
    this.lastNow = now;
    const dAngle = this.lastAngle === null ? 0 : state.angle - this.lastAngle;
    this.lastAngle = state.angle;
    // The board tips toward the side it is turning down (display only, eased over ~0.18 s).
    const steer = Math.max(-1, Math.min(1, dAngle / Math.max(1, dt) / 40));
    if (this.leaned) {
      // tiltRev 14: the board leans with the pad on both axes, up to 6.5° (eased over ~0.12 s; the gallery's lean).
      this.tip = (ease(this.rig, "tip", (-(state.lx ?? 0) / TILT_LEAN_R) * TILT_LEAN_TABLE_DEG, dt, 120) * Math.PI) / 180;
      this.pitch = (ease(this.rig, "pitch", ((state.ly ?? 0) / TILT_LEAN_R) * TILT_LEAN_TABLE_DEG, dt, 120) * Math.PI) / 180;
    } else {
      this.tip = (ease(this.rig, "tip", -steer * TILT_TIP_MAX_DEG, dt, 180) * Math.PI) / 180;
      this.pitch = 0;
    }
    this.tipper.rotation.set(this.pitch, 0, this.tip);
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
    const p = project(this.cam, boardToScene([x, h, y], this.rot, this.zoom, this.tip, this.pitch));
    return { x: p.x, y: p.y };
  };

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<TiltState>, size: CanvasSize): void {
    drawTiltOverlay(ctx, state as TiltState, size, { rot: this.rot, zoom: this.zoom, at: (x, y) => this.at(x, y, (mazeOf(state).br / FP)) });
  }

  dispose(): void {
    this.clear(this.mazeGroup);
    this.clear(this.pickups);
    this.keyEdge.dispose();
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
  // Every level deals tiltRev 15, so the table it draws is fetched ahead; an older round loads its own props in create.
  preload: () => import("./tiltTable3d").then((table) => table.preloadTiltTable()).then(
    () => undefined,
    () => undefined,
  ),
  async create(canvas, state, onLost) {
    if (!state.big) return null;
    // tiltRev 15: the signed walnut table (Dec 2026), its own scene and models.
    if (state.plate) return (await import("./tiltTable3d")).createTiltTable(canvas, onLost);
    const props = await loadProps(TILT_3D_URL);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new TiltView(host, props);
  },
};
