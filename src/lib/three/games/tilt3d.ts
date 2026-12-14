/**
 * Tilt in 3D (the 3D engine's pilot, 14 Dec 2026; display only). The Strategy gallery's signed-off look (#714): today's
 * round walnut disc on its brass ring over the walnut table, gold-topped brass walls, clearer ice, glass marbles, the
 * lean camera, and a marble that drops into the pit on a fall. It only reads the sim's state (CLAUDE.md rule 1): the
 * stage runs the same sim, input log and pointer mapping whether this view or the 2D renderer draws.
 *
 * Placement comes from tilt3dLayout.ts (three-free, the bounds check's source); the camera from the engine's lean rig;
 * everything drawn over the world (HUD pills, the success layer, the finish plaque) from the 2D renderer's
 * `drawTiltOverlay`, on the stage's transparent 2D canvas.
 */
import {
  CanvasTexture,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  Object3D,
  PlaneGeometry,
  ReplaceStencilOp,
  SRGBColorSpace,
  type Material,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { TILT_X_FALL_HOLD, TILT_X_H, TILT_X_W, type Maze, type TiltState } from "@/lib/arcade/tilt";
import { KEY_COLOURS, TILT_MARBLE_AMBER, TILT_MARBLE_BLUE, discRadiusX, drawTiltOverlay, drawWalnutTable, tiltFillZoom } from "@/lib/arcade/tiltArt.renderer";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type Prop, type PropSet } from "../loader";
import { cameraMatrices, project, type CameraMatrices, type Vec3 } from "../projection";
import { leanRig, rigMemory } from "../rig";
import type { ThreeView, ThreeViewModule } from "../view";
import { TILT_3D_URL } from "./tilt3d.data";
import { TILT3D, cupPiece, gatePieces, icePieces, keyPieces, marblePiece, mazeOf, pitPieces, wallPieces, type Piece } from "./tilt3dLayout";

const FP = 256;
const W = TILT_X_W;
const H = TILT_X_H;
/** The lean camera's figures (#714): 6.5° back, up to 1.6° of roll with the push. */
export const TILT_LEAN_DEG = 6.5;
export const TILT_MAX_ROLL_DEG = 1.6;
/** How far the walnut table sits under the disc's face (world px), and the fall's drop length. */
const TABLE_DROP = 26;
const DROP_MS = 700;
/** Side margin the disc and its ring keep inside the world's width once projected (world px). */
const FIT_MARGIN = 3;

/**
 * The zoom that fits a disc of radius R (its ring included) inside the world's width under the lean camera at its
 * fullest roll: the 2D renderer's fill zoom, shrunk only as far as the lean's perspective needs.
 */
export function tiltFitZoom(R: number): number {
  let zoom = tiltFillZoom(R);
  for (let k = 0; k < 6; k++) {
    let left = Infinity, right = -Infinity;
    for (const roll of [-TILT_MAX_ROLL_DEG, TILT_MAX_ROLL_DEG]) {
      const cam = cameraMatrices(leanPose(roll), W, H);
      for (let a = 0; a < 32; a++) {
        const t = (a / 32) * Math.PI * 2;
        const rr = (R + 9) * zoom;
        const p = project(cam, [W / 2 + Math.cos(t) * rr, TILT3D.ringLift * zoom, H / 2 + Math.sin(t) * rr]);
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

function leanPose(rollDeg: number) {
  const mem = rigMemory();
  mem.v["roll"] = rollDeg;
  return leanRig(mem, W, H, rollDeg / TILT_MAX_ROLL_DEG, 0, { leanDeg: TILT_LEAN_DEG, maxRollDeg: TILT_MAX_ROLL_DEG });
}

/** A point in the disc's frame → the scene (the board group's transform, as a plain function for `at` and the check). */
export function boardToScene(p: Vec3, rot: number, zoom: number): Vec3 {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [W / 2 + zoom * (c * p[0] - s * p[2]), zoom * p[1], H / 2 + zoom * (s * p[0] + c * p[2])];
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

interface Drop {
  tag: string;
  from: [number, number];
  to: [number, number];
  at: number;
}

class TiltView implements ThreeView<TiltState> {
  private readonly host;
  private readonly props: PropSet;
  private readonly board = new Group();
  private readonly mazeGroup = new Group();
  private readonly pickups = new Group();
  private readonly marbles = new Map<string, Mesh>();
  private readonly shadows = new Map<string, Mesh>();
  private readonly cups: Mesh[] = [];
  private readonly rig = rigMemory();
  private readonly disposeLights: () => void;
  private maze: Maze | null = null;
  private keyMask = -1;
  private zoom = 1;
  private rot = 0;
  private lastAngle: number | null = null;
  private lastNow = 0;
  private cam: CameraMatrices | null = null;
  private falls = 0;
  private lastPos = new Map<string, [number, number]>();
  private drops: Drop[] = [];

  constructor(host: NonNullable<ReturnType<typeof createHost>>, props: PropSet) {
    this.host = host;
    this.props = props;
    const scene = host.scene;
    scene.background = new Color("#20140C");
    // A check builds the view on a host with no renderer (three-tilt-check): no lights, nothing drawn.
    this.disposeLights = host.renderer ? applyLighting(host.renderer, scene, "lamp", 900) : () => undefined;
    scene.traverse((o) => {
      const l = o as { isDirectionalLight?: boolean; target?: Object3D; position?: { add(v: unknown): void } };
      if (l.isDirectionalLight && l.target) {
        l.target.position.set(W / 2, 0, H / 2);
        (o as Object3D).position.add(l.target.position);
      }
    });
    // The walnut table, screen-fixed under the board (the 2D table's own painter, so the colours match).
    const tex = tableTexture();
    const table = new Mesh(new PlaneGeometry(W * 1.4, H * 1.4), new MeshBasicMaterial({ color: tex ? 0xffffff : 0x2b1a10, map: tex, toneMapped: false }));
    table.rotation.x = -Math.PI / 2;
    table.position.set(W / 2, -TABLE_DROP, H / 2);
    scene.add(table);
    // The disc's fixed pointer at the top (the 2D renderer's gold triangle).
    const pointer = new Mesh(new ConeGeometry(6, 11, 3), new MeshStandardMaterial({ color: "#F2C75C", metalness: 1, roughness: 0.3 }));
    pointer.rotation.set(-Math.PI / 2, 0, Math.PI);
    pointer.name = "pointer";
    scene.add(pointer);
    // The board's soft drop shadow on the table, away from the lamp (the 2D bed's shadow), screen-fixed.
    const drop = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: blobTexture(0.78, 0.8), transparent: true, depthWrite: false, toneMapped: false }));
    drop.name = "drop";
    drop.rotation.x = -Math.PI / 2;
    scene.add(drop);
    this.board.position.set(W / 2, 0, H / 2);
    scene.add(this.board);
    const disc = props.get("disc");
    if (disc) {
      const src = (Array.isArray(disc.material) ? disc.material[0]! : disc.material) as MeshStandardMaterial;
      const mesh = new Mesh(disc.geometry, this.stencilled(new MeshBasicMaterial({ map: src.map, color: 0xffffff })));
      mesh.name = "disc";
      this.board.add(mesh);
    }
    const ring = props.get("ring");
    if (ring) {
      const mesh = new Mesh(ring.geometry, ring.material);
      mesh.name = "ring";
      this.board.add(mesh);
    }
    this.board.add(this.mazeGroup, this.pickups);
    // The rim's dial (the 2D renderer's 48 brass notches, a long one every fourth), turning with the disc.
    const tick = props.get("wall");
    if (tick) {
      const dial = new InstancedMesh(tick.geometry, new MeshStandardMaterial({ color: "#FFE296", metalness: 1, roughness: 0.35 }), 48);
      dial.name = "dial";
      dial.frustumCulled = false;
      dial.userData["own"] = [dial.material as Material];
      this.board.add(dial);
    }
    const shadowTex = blobTexture();
    for (const [tag, colour] of [["blue", TILT_MARBLE_BLUE], ["amber", TILT_MARBLE_AMBER]] as const) {
      const marble = props.get("marble");
      if (!marble) continue;
      const mat = (Array.isArray(marble.material) ? marble.material[0]! : marble.material).clone() as MeshPhysicalMaterial;
      mat.color = new Color(colour);
      const mesh = new Mesh(marble.geometry, mat);
      mesh.name = `marble-${tag}`;
      mesh.visible = false;
      this.board.add(mesh);
      this.marbles.set(tag, mesh);
      const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, color: shadowTex ? 0xffffff : 0x000000, opacity: shadowTex ? 1 : 0.3 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.renderOrder = 2;
      shadow.visible = false;
      this.board.add(shadow);
      this.shadows.set(tag, shadow);
    }
  }

  /** The disc's face skips the pits' openings (the stencil the pit masks write), so a marble can drop into them. */
  private stencilled(material: Material | Material[]): Material | Material[] {
    const one = (m: Material) => {
      const c = m.clone();
      c.stencilWrite = true;
      c.stencilRef = 1;
      c.stencilFunc = NotEqualStencilFunc;
      return c;
    };
    return Array.isArray(material) ? material.map(one) : one(material);
  }

  private clear(group: Group): void {
    for (const child of [...group.children]) {
      group.remove(child);
      const mesh = child as Mesh;
      if ((mesh as unknown as InstancedMesh).isInstancedMesh) (mesh as unknown as InstancedMesh).dispose();
      const own = (mesh.userData as { own?: Material[] }).own;
      own?.forEach((m) => m.dispose());
    }
  }

  private buildMaze(m: Maze): void {
    this.clear(this.mazeGroup);
    this.maze = m;
    const R = discRadiusX(m, true);
    this.zoom = tiltFitZoom(R);
    const disc = this.board.getObjectByName("disc");
    disc?.scale.set(R, R, R);
    const dial = this.board.getObjectByName("dial") as InstancedMesh | undefined;
    if (dial) {
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const long = k % 4 === 0;
        const r0 = R + 6, r1 = R + (long ? 15 : 11);
        dummy.position.set(Math.cos(a) * (r0 + r1) / 2, 0, Math.sin(a) * (r0 + r1) / 2);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.set(r1 - r0, 0.8, long ? 2 : 1.3);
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
      this.mazeGroup.add(mesh);
    }
    const pit = this.props.get("pit");
    const pits = pitPieces(m);
    if (pit && pits.length) {
      // The openings first (stencil only), then the pits' walls and floor, drawn into the disc's hole.
      const mask = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: ReplaceStencilOp }), pits.length);
      pits.forEach((p, i) => place(mask, i, { ...p, scale: [p.scale[0], 1, p.scale[2]] }, 0.01));
      mask.renderOrder = -1;
      mask.userData["own"] = [mask.material as Material];
      this.mazeGroup.add(mask);
      this.mazeGroup.add(instanced(pit, pits));
    }
    this.cups.length = 0;
    const cup = this.props.get("cup");
    if (cup) {
      const add = (exit: number, dir: number, tag: string, colour: string) => {
        const p = cupPiece(m, exit, dir, tag);
        // The brass lip stays brass; the glass floor takes its marble's colour (the 2D cup's fill).
        const mat = Array.isArray(cup.material) ? cup.material.map((x, i) => (i === 0 ? x : (tinted(x, colour) as Material))) : tinted(cup.material, colour);
        const mesh = new Mesh(cup.geometry, mat);
        mesh.position.set(p.at[0], 0.4, p.at[2]);
        mesh.scale.set(...p.scale);
        const shared = Array.isArray(cup.material) ? cup.material : [cup.material];
        mesh.userData["own"] = (Array.isArray(mat) ? mat : [mat]).filter((x) => !shared.includes(x));
        mesh.userData["tag"] = tag;
        this.mazeGroup.add(mesh);
        this.cups.push(mesh);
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
        const mesh = new Mesh(key.geometry, mat);
        mesh.position.set(...p.at);
        mesh.scale.set(...p.scale);
        mesh.rotation.y = -p.turn;
        mesh.userData["own"] = Array.isArray(mat) ? mat : [mat];
        mesh.userData["key"] = true;
        this.pickups.add(mesh);
      }
    }
    const wall = this.props.get("wall");
    if (wall) {
      for (const p of gatePieces(m, state)) {
        const colour = KEY_COLOURS[Number(p.tag) % KEY_COLOURS.length]!;
        // Taller than the walls and in its key's colour, so a shut gate never reads as a wall.
        const mat = new MeshStandardMaterial({ color: colour.dark, emissive: new Color(colour.body), emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.35 });
        const mesh = new Mesh(wall.geometry, mat);
        mesh.position.set(...p.at);
        mesh.scale.set(...p.scale);
        mesh.userData["own"] = [mat];
        this.pickups.add(mesh);
      }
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
    for (const ball of balls) {
      const mesh = this.marbles.get(ball.tag)!;
      const shadow = this.shadows.get(ball.tag)!;
      const p = marblePiece(m, ball.x, ball.y, ball.tag);
      const r = p.scale[0];
      this.lastPos.set(ball.tag, [p.at[0], p.at[2]]);
      mesh.visible = !done;
      shadow.visible = !done && !ball.home;
      mesh.scale.set(r, r, r);
      if (ball.home) {
        const cup = this.cups.find((c) => c.userData["tag"] === ball.tag);
        if (cup) mesh.position.set(cup.position.x, r * 0.55, cup.position.z);
        continue;
      }
      const drop = this.drops.find((d) => d.tag === ball.tag);
      const hold = ball.tag === "blue" ? state.holdA : state.holdB;
      const holdLeft = (hold ?? 0) - state.tick;
      if (drop && now - drop.at < DROP_MS) {
        // Rolls to the pit's centre and sinks below the face, then (the sim's hold) reappears at its start.
        const u = (now - drop.at) / DROP_MS;
        const e = Math.min(1, u * 2.6);
        const x = drop.from[0] + (drop.to[0] - drop.from[0]) * e;
        const z = drop.from[1] + (drop.to[1] - drop.from[1]) * e;
        const sink = u < 0.3 ? 0 : ((u - 0.3) / 0.7) ** 1.6 * (TILT3D.pitDepth + 2 * r);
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
    const steer = Math.max(-1, Math.min(1, dAngle / Math.max(1, dt) / 40));
    const pose = leanRig(this.rig, W, H, steer, dt, { leanDeg: TILT_LEAN_DEG, maxRollDeg: TILT_MAX_ROLL_DEG });
    this.cam = cameraMatrices(pose, W, H);
    this.board.rotation.set(0, -rot, 0);
    this.board.scale.setScalar(this.zoom);
    const R = discRadiusX(m, true);
    const drop = this.host.scene.getObjectByName("drop");
    if (drop) {
      const d = (R + 30) * 2 * this.zoom;
      drop.position.set(W / 2 + 8, -TABLE_DROP + 0.5, H / 2 + 10);
      drop.scale.set(d, d, 1);
    }
    const pointer = this.host.scene.getObjectByName("pointer");
    pointer?.position.set(W / 2, 4, H / 2 - (R + 18) * this.zoom);
    this.placeMarbles(m, state, now);
    // Software GL (headless Chromium, a broken driver): the light tier's materials (lighting.ts).
    if (this.host.software) liteMaterials(this.host.scene);
    this.host.setCamera(this.cam);
    this.host.render(size.width, size.height, ratio);
  }

  /** A maze-centred point (h above the face) → world px, through the camera this frame drew with. */
  at = (x: number, y: number, h = 0): { x: number; y: number } => {
    const cam = this.cam ?? cameraMatrices(leanPose(0), W, H);
    const p = project(cam, boardToScene([x, h, y], this.rot, this.zoom));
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
