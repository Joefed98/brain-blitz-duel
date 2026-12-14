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
import { TILT3D, cupPiece, gatePieces, icePieces, keyPieces, marblePiece, mazeOf, pitPieces, wallPieces, type Piece } from "./tilt3dLayout";

const FP = 256;
const W = TILT_X_W;
const H = TILT_X_H;
/** The camera: leaned 20° back from straight down (Joe: 15–25°), fixed on the disc's centre. */
export const TILT_LEAN_DEG = 20;
/** The board tips up to this far about the screen's vertical as it turns (display only, eased). */
export const TILT_TIP_MAX_DEG = 6;
/** How far the walnut table sits under the disc's face (world px), and the fall's drop length. */
const TABLE_DROP = 26;
const DROP_MS = 560;
/** The disc's colour multiplier (linear RGB): the lamp's light × this ≈ white on the 2D walnut image. */
const DISC_TINT: [number, number, number] = [0.56, 0.43, 0.33];
/** Side margin the disc and its ring keep inside the world's width once projected (world px). */
const FIT_MARGIN = 1;

/** The camera every frame draws with (fixed: the board tips, the camera does not move). */
export function tiltPose(): CameraPose {
  return topDownPose(W, H, { leanDeg: TILT_LEAN_DEG });
}

/**
 * The zoom that fits a disc of radius R (its ring and dial included) inside the world's width under the angled camera
 * at the board's fullest tip: the 2D renderer's fill zoom, shrunk only as far as the perspective needs.
 */
export function tiltFitZoom(R: number): number {
  const cam = cameraMatrices(tiltPose(), W, H);
  let zoom = tiltFillZoom(R);
  for (let k = 0; k < 6; k++) {
    let left = Infinity, right = -Infinity;
    for (const tipDeg of [-TILT_TIP_MAX_DEG, TILT_TIP_MAX_DEG]) {
      const tip = (tipDeg * Math.PI) / 180;
      for (let a = 0; a < 48; a++) {
        const t = (a / 48) * Math.PI * 2;
        for (const h of [0, TILT3D.ringLift]) {
          const p = project(cam, boardToScene([Math.cos(t) * (R + 9), h, Math.sin(t) * (R + 9)], 0, zoom, tip));
          left = Math.min(left, p.x);
          right = Math.max(right, p.x);
        }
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
  const w = TILT3D.gateW, h = TILT3D.gateH;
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
  private readonly glowTex = glowTexture();
  private maze: Maze | null = null;
  private keyMask = -1;
  private zoom = 1;
  private rot = 0;
  private tip = 0;
  private lastAngle: number | null = null;
  private lastNow = 0;
  private readonly cam: CameraMatrices = cameraMatrices(tiltPose(), W, H);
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
    // The walnut table, screen-fixed under the board (the 2D table's own painter, so the colours match).
    const tex = tableTexture();
    const table = new Mesh(new PlaneGeometry(W * 1.4, H * 1.4), new MeshBasicMaterial({ color: tex ? 0xffffff : 0x2b1a10, map: tex, toneMapped: false }));
    table.rotation.x = -Math.PI / 2;
    table.position.set(W / 2, -TABLE_DROP, H / 2);
    scene.add(table);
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
      const mesh = new Mesh(disc.geometry, mat);
      mesh.name = "disc";
      mesh.receiveShadow = true;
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
    const ring = props.get("ring");
    if (ring) {
      const mesh = new Mesh(ring.geometry, ring.material);
      mesh.name = "ring";
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.board.add(mesh);
    }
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
    this.zoom = tiltFitZoom(R);
    const disc = this.board.getObjectByName("disc");
    disc?.scale.set(R, R, R);
    this.gloss?.scale.setScalar(R * this.zoom);
    const dial = this.board.getObjectByName("dial") as InstancedMesh | undefined;
    if (dial) {
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const long = k % 4 === 0;
        const r0 = R + 6, r1 = R + (long ? 15 : 11);
        dummy.position.set(Math.cos(a) * (r0 + r1) / 2, 0, Math.sin(a) * (r0 + r1) / 2);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.set(r1 - r0, 1.2, long ? 2 : 1.3);
        dummy.updateMatrix();
        dial.setMatrixAt(k, dummy.matrix);
      }
      dial.instanceMatrix.needsUpdate = true;
    }
    const ring = this.board.getObjectByName("ring");
    if (ring) {
      ring.scale.set(R + 3.6, R + 3.6, R + 3.6);
      ring.position.y = TILT3D.ringLift;
    }
    const wall = this.props.get("wall");
    if (wall) this.mazeGroup.add(instanced(wall, wallPieces(m)));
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
      for (const p of keyPieces(m, state, this.rot)) {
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
        mesh.rotation.y = -p.turn;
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
    for (const p of gatePieces(m, state)) {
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
      if (drop && now - drop.at < DROP_MS) {
        // Rolls to the pit's centre and sinks below the face, then (the sim's hold) reappears at its start.
        const u = (now - drop.at) / DROP_MS;
        const e = Math.min(1, u * 4);
        const x = drop.from[0] + (drop.to[0] - drop.from[0]) * e;
        const z = drop.from[1] + (drop.to[1] - drop.from[1]) * e;
        const sink = u < 0.2 ? 0 : ((u - 0.2) / 0.8) ** 1.3 * (TILT3D.pitDepth + 2 * r);
        mesh.position.set(x, r - sink, z);
        shadow.visible = false;
        continue;
      }
      this.drops = this.drops.filter((d) => d.tag !== ball.tag || now - d.at < DROP_MS);
      mesh.position.set(p.at[0], r, p.at[2]);
      // Rolling: the marble turns about the axis across its motion (display only).
      const v = ball.tag === "blue" ? [state.vx, state.vy] : [0, 0];
      mesh.rotation.x += (v[1]! / FP) / Math.max(1, r) * 0.5;
      mesh.rotation.z -= (v[0]! / FP) / Math.max(1, r) * 0.5;
      // Fading in at the start after a fall (the 2D renderer's hold alpha), by scale: no transparent glass sorting.
      if (holdLeft > 0) {
        const k = 0.25 + 0.75 * (1 - holdLeft / TILT_X_FALL_HOLD);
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
    // Keys stay upright on the screen as the disc turns (the 2D key's −rot, then its −0.6 tilt).
    for (const child of this.pickups.children) if (child.userData["key"]) child.rotation.y = rot + 0.6;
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
      const d = (R + 30) * 2 * this.zoom;
      drop.position.set(W / 2 + 8, -TABLE_DROP + 0.5, H / 2 + 10);
      drop.scale.set(d, d, 1);
    }
    const pointer = this.tipper.getObjectByName("pointer");
    pointer?.position.set(0, 4, -(R + 18) * this.zoom);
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
