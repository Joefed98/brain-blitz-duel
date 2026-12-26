/**
 * Topsy-Turvy's 3D board (the Pattern redesign, 14 Dec 2026, Joe's signed-off gallery round 3; display only): today's
 * dark board, raised grey blocks, ringed holes and glossy balls as a real slab leaning back from the player, tipping
 * toward each tilt while the balls roll (a turning band reads as rolling) and drop into their holes, with the key
 * light's shadows. Built on the 3D engine (host.ts, lighting.ts, projection.ts): no models to load, every piece is made
 * here from three.js's own shapes and painted textures, so nothing is fetched but three.js itself.
 *
 * It reads a `Topsy3dFrame` (topsy3dLayout.ts: the board, the balls, their rolls, the last tilt, the finish) and the
 * time, and never writes to it. topsyBoard.tsx lays its transparent canvas over the board's square box and falls back
 * to the 2D board on reduced motion, Battery saver, the low-end step-down, no WebGL, a lost context or any throw.
 */
import {
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  ShadowMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  AdditiveBlending,
  BoxGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import type { CanvasSize } from "@/lib/arcade/engine";
import { TOPSY_HOME, TOPSY_SIZE, topsyBarCells } from "@/lib/duel/topsy";
import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import type { ThreeView, ThreeViewModule } from "../view";
import {
  TOPSY_BALL_R,
  TOPSY_BLOCK_H,
  TOPSY_MARK_PATHS,
  TOPSY_SLAB_THICK,
  ballAt,
  boardGeometry,
  easeAt,
  finishAt,
  tipAt,
  topsyFit,
  topsySwitchMark,
  type Topsy3dFrame,
} from "./topsy3dLayout";

/** The ball colours, in ball order: the same list as topsyBoard.tsx TOPSY_COLOURS (topsy-3d-check proves it). */
export const TOPSY_3D_COLOURS = ["#F5C542", "#2FD4C4", "#A97BFF", "#FF5FA2", "#4F8BFF", "#FF8A3D", "#8BE04A", "#E8ECF2"] as const;
const LOSS_RED = "#FF4D5E";
/** The face's shade (unlit: the painted squares exactly the gallery's dark navy, not washed grey by the lights). */
const FACE_SHADE = "#ffffff";
/** The blocks' grey under the lights (the gallery's #c3c8d3 → #8d94a3 tops). */
const BLOCK_GREY = "#868d9b";
/** How far the loss dims the board (the gallery's veil, 0.32 of near black). */
const LOSS_DIM = 0.32;

function canvas(w: number, h = w): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  return ctx ? { c, ctx } : null;
}

function texture(c: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The board's face: the dark well and its squares (the gallery's tiles, a faint top edge each), on the slab's frame. */
function faceTexture(): CanvasTexture | null {
  const px = 1024;
  const k = canvas(px);
  if (!k) return null;
  const { c, ctx } = k;
  const g = boardGeometry(px);
  const frame = ctx.createLinearGradient(0, 0, 0, px);
  frame.addColorStop(0, "#3a4566");
  frame.addColorStop(1, "#1d2338");
  ctx.fillStyle = frame;
  roundRect(ctx, 0, 0, px, px, px * 0.03);
  ctx.fill();
  ctx.fillStyle = "#090c16";
  roundRect(ctx, g.inset - 2, g.inset - 2, px - 2 * g.inset + 4, px - 2 * g.inset + 4, 8);
  ctx.fill();
  for (let y = 0; y < TOPSY_SIZE; y++)
    for (let x = 0; x < TOPSY_SIZE; x++) {
      const cx = g.inset + x * g.cell, cy = g.inset + y * g.cell;
      const tile = ctx.createLinearGradient(0, cy, 0, cy + g.cell);
      tile.addColorStop(0, "#1f2740");
      tile.addColorStop(1, "#121726");
      ctx.fillStyle = tile;
      roundRect(ctx, cx + 3, cy + 3, g.cell - 6, g.cell - 6, g.cell * 0.14);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      roundRect(ctx, cx + 6, cy + 3.5, g.cell - 12, 2, 1);
      ctx.fill();
    }
  // The frame's lit inner edge.
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 3;
  roundRect(ctx, 2, 2, px - 4, px - 4, px * 0.03);
  ctx.stroke();
  return texture(c);
}

/** The slab's sides (the gallery's front face: lit steel at the top edge, darkening to near black at its foot). */
function sideTexture(): CanvasTexture | null {
  const k = canvas(16, 128);
  if (!k) return null;
  const { c, ctx } = k;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#3a4566");
  g.addColorStop(0.4, "#252d46");
  g.addColorStop(1, "#0d111d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 128);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(0, 0, 16, 3);
  return texture(c);
}

function markPath(ctx: CanvasRenderingContext2D, index: number, x: number, y: number, size: number): void {
  const p = new Path2D(TOPSY_MARK_PATHS[index % TOPSY_MARK_PATHS.length]!);
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.fill(p);
  ctx.restore();
}

/** A hole: the dark pocket, the dashed ring in its ball's colour and the ball's mark faint in the middle. */
function holeTexture(index: number): CanvasTexture | null {
  const px = 128;
  const k = canvas(px);
  if (!k) return null;
  const { c, ctx } = k;
  const col = TOPSY_3D_COLOURS[index % TOPSY_3D_COLOURS.length]!;
  const g = ctx.createRadialGradient(64, 60, 4, 64, 64, 58);
  g.addColorStop(0, "#000000");
  g.addColorStop(0.72, "#05070d");
  g.addColorStop(1, "#2a3350");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fill();
  // The gallery's dashed ring in the ball's colour, glowing (drawn twice: the soft glow, then the crisp dashes).
  ctx.strokeStyle = col;
  ctx.setLineDash([17, 9]);
  ctx.shadowColor = col;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = col;
  markPath(ctx, index, 64, 64, 36);
  return texture(c);
}

/** A ball's skin: its colour, a darker lower half's shade and one white band round it (the band turns as it rolls). */
function ballTexture(index: number): CanvasTexture | null {
  const k = canvas(256, 128);
  if (!k) return null;
  const { c, ctx } = k;
  const col = TOPSY_3D_COLOURS[index % TOPSY_3D_COLOURS.length]!;
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, 256, 128);
  // The band: a meridian (u = 0 and u = ½ are the same great circle), white with soft edges.
  for (const u of [0, 128]) {
    const g = ctx.createLinearGradient(u - 14, 0, u + 14, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.3, "rgba(255,255,255,0.85)");
    g.addColorStop(0.7, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(u - 14, 0, 28, 128);
    if (u === 0) ctx.fillRect(256 - 14, 0, 14, 128);
  }
  return texture(c);
}

/** The mark over a ball (dark, as the 2D ball's), facing the camera whatever way the ball has turned. */
function markTexture(index: number, colour: string, alpha: number): CanvasTexture | null {
  const k = canvas(64);
  if (!k) return null;
  const { c, ctx } = k;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  markPath(ctx, index, 32, 32, 60);
  return texture(c);
}

/** A switch cup's ring and arrow (gravityRev 10), the 2D board's own shape. */
function switchTexture(kind: "bar" | "spin", dir: 1 | -1): CanvasTexture | null {
  const k = canvas(128);
  if (!k) return null;
  const { c, ctx } = k;
  const m = topsySwitchMark(kind, dir);
  ctx.scale(128 / 30, 128 / 30);
  ctx.translate(3, 3);
  ctx.strokeStyle = ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 1.7;
  ctx.setLineDash(m.dash);
  ctx.stroke(new Path2D(m.ring));
  ctx.fill(new Path2D(m.head));
  return texture(c);
}

/** The pivoting wall's stripes, and the dashed outline of where it goes. */
function barTexture(ghost: boolean): CanvasTexture | null {
  const k = canvas(192, 64);
  if (!k) return null;
  const { c, ctx } = k;
  if (ghost) {
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 9]);
    ctx.strokeRect(6, 6, 180, 52);
    return texture(c);
  }
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(0, 0, 192, 64);
  ctx.fillStyle = "#2a2f3d";
  for (let x = -64; x < 192; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 64, 0);
    ctx.lineTo(x + 80, 0);
    ctx.lineTo(x + 16, 64);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(96, 32, 11, 0, Math.PI * 2);
  ctx.fill();
  return texture(c);
}

/** A soft round shadow (the balls' and the slab's), in the light tier as well as the full. */
function blobTexture(alpha: number): CanvasTexture | null {
  const k = canvas(64);
  if (!k) return null;
  const { c, ctx } = k;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

interface BallParts {
  root: Group;
  spin: Mesh;
  mark: Sprite;
  shadow: Mesh;
  loss: Mesh;
  /** The turn the ball had when its latest roll started, and that roll's start (so the turn carries over). */
  base: Quaternion;
  rollStart: number;
}

const UP = new Vector3(0, 1, 0);
const tmpAxis = new Vector3();
const tmpQ = new Quaternion();
const dummy = new Object3D();

class TopsyView implements ThreeView<Topsy3dFrame> {
  /** Tips toward a tilt; the tray in it turns (gravityRev 10) and holds every piece. */
  private tip = new Group();
  private board = new Group();
  private bar: { wall: Group; ghost: Mesh } | null = null;
  /** Each switch cup's ring, by ball. */
  private switches: { ball: number; ring: Mesh }[] = [];
  private built: { key: number; S: number; board: unknown } | null = null;
  private balls: BallParts[] = [];
  private flares: Mesh[] = [];
  /** The face and blocks, dimmed by the loss (their base colours kept in `dimBase`). */
  private dimmed: Mesh[] = [];
  private dimBase = new Map<Mesh, Color>();
  private owned: Material[] = [];
  private disposeLights: () => void;

  constructor(private host: ThreeHost) {
    this.tip.add(this.board);
    host.scene.add(this.tip);
    this.disposeLights = applyLighting(host.renderer, host.scene, "studio", 1200, { centre: [0, 0, 0], half: 260, mapSize: 1024, radius: 4 });
  }

  private clear(): void {
    this.board.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
    });
    for (const m of this.owned) {
      (m as MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
    this.owned = [];
    this.board.clear();
    this.balls = [];
    this.flares = [];
    this.bar = null;
    this.switches = [];
    this.dimmed = [];
    this.dimBase.clear();
  }

  private own<T extends Material>(m: T): T {
    this.owned.push(m);
    return m;
  }

  /** Builds the board for a box of S px (a new board, a new size). */
  private build(frame: Topsy3dFrame, S: number): void {
    this.clear();
    const { zoom } = topsyFit(S);
    this.tip.scale.setScalar(zoom);
    const g = boardGeometry(S);
    const cell = g.cell;
    const thick = cell * TOPSY_SLAB_THICK;

    // The slab: its sides (the frame's steel), its face (the squares), and a soft shadow on the page under it.
    // The front and sides carry the gallery's front face (sideTexture); top and bottom the frame's steel.
    const steel = this.own(new MeshStandardMaterial({ color: new Color("#28304a"), roughness: 0.45, metalness: 0.35 }));
    const skirt = this.own(new MeshStandardMaterial({ map: sideTexture(), roughness: 0.5, metalness: 0.2 }));
    const sides = new Mesh(new BoxGeometry(S, thick, S), [skirt, skirt, steel, steel, skirt, skirt]);
    sides.position.y = -thick / 2 - 0.2;
    sides.receiveShadow = true;
    this.board.add(sides);
    // The face as the gallery draws it: dark squares on the darker well, in their own painted light (so the key light
    // doesn't wash the squares grey).
    const face = new Mesh(new PlaneGeometry(S, S), this.own(new MeshBasicMaterial({ map: faceTexture(), color: new Color(FACE_SHADE), toneMapped: false })));
    face.rotation.x = -Math.PI / 2;
    this.board.add(face);
    // The face is drawn in its own (painted) light, so the key light's shadows fall on a catcher just over it.
    const catcher = new Mesh(new PlaneGeometry(S, S), this.own(new ShadowMaterial({ opacity: 0.45 })));
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = 0.1;
    catcher.receiveShadow = true;
    this.board.add(catcher);
    this.dimmed = [face];
    const under = new Mesh(new PlaneGeometry(S * 1.12, S * 1.12), this.own(new MeshBasicMaterial({ map: blobTexture(0.6), transparent: true, depthWrite: false })));
    under.rotation.x = -Math.PI / 2;
    // The page's shadow peeks out under the near edge, as the gallery's floor shadow.
    under.position.set(0, -thick - 6, S * 0.06);
    this.board.add(under);

    // Holes: flat on the face, the flare ring over each (lit on the win).
    frame.board.holes.forEach((square, i) => {
      const [x, z] = g.centre(square);
      const hole = new Mesh(new PlaneGeometry(cell * 0.92, cell * 0.92), this.own(new MeshStandardMaterial({ map: holeTexture(i), transparent: true, roughness: 0.8, depthWrite: false })));
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(x, 0.25, z);
      hole.receiveShadow = true;
      this.board.add(hole);
      const col = TOPSY_3D_COLOURS[i % TOPSY_3D_COLOURS.length]!;
      const flare = new Mesh(new RingGeometry(cell * 0.4, cell * 0.5, 40), this.own(new MeshBasicMaterial({ color: new Color(col), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })));
      flare.rotation.x = -Math.PI / 2;
      flare.position.set(x, 0.6, z);
      this.board.add(flare);
      this.flares.push(flare);
    });

    // Blocks: today's mid-grey blocks, raised, lit from above.
    if (frame.board.walls.length) {
      const geo = new RoundedBoxGeometry(cell - 3, cell * TOPSY_BLOCK_H, cell - 3, 2, cell * 0.12);
      // The gallery's grey: a lit top (#c3c8d3 → #8d94a3) over darker sides, so the blocks read raised, not white.
      const blocks = new InstancedMesh(geo, this.own(new MeshStandardMaterial({ color: new Color(BLOCK_GREY), roughness: 0.5, metalness: 0.08 })), frame.board.walls.length);
      frame.board.walls.forEach((square, i) => {
        const [x, z] = g.centre(square);
        dummy.position.set(x, (cell * TOPSY_BLOCK_H) / 2, z);
        dummy.updateMatrix();
        blocks.setMatrixAt(i, dummy.matrix);
      });
      blocks.castShadow = true;
      blocks.receiveShadow = true;
      this.board.add(blocks);
      this.dimmed.push(blocks);
    }

    // gravityRev 10: the switch cups' rings, and the striped wall on its pivot over the outline of its next place.
    const mark = (kind: "bar" | "spin", s: { ball: number; dir: 1 | -1 }) => {
      const [x, z] = g.centre(frame.board.holes[s.ball]!);
      const ring = new Mesh(new PlaneGeometry(cell * 1.25, cell * 1.25), this.own(new MeshBasicMaterial({ map: switchTexture(kind, s.dir), transparent: true, depthWrite: false })));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.8, z);
      this.board.add(ring);
      this.switches.push({ ball: s.ball, ring });
    };
    for (const s of frame.board.spins ?? []) mark("spin", s);
    const { bar } = frame.board;
    if (bar) {
      mark("bar", bar);
      const [x, z] = g.centre(bar.at);
      const wall = new Group();
      const side = this.own(new MeshStandardMaterial({ color: new Color("#a8842f"), roughness: 0.5, metalness: 0.08 }));
      const top = this.own(new MeshStandardMaterial({ map: barTexture(false), roughness: 0.5, metalness: 0.08 }));
      const box = new Mesh(new BoxGeometry(3 * cell - 3, cell * TOPSY_BLOCK_H, cell - 3), [side, side, top, side, side, side]);
      box.position.y = (cell * TOPSY_BLOCK_H) / 2;
      box.castShadow = true;
      box.receiveShadow = true;
      wall.add(box);
      wall.position.set(x, 0, z);
      const ghost = new Mesh(new PlaneGeometry(3 * cell - 3, cell - 3), this.own(new MeshBasicMaterial({ map: barTexture(true), transparent: true, depthWrite: false })));
      ghost.rotation.set(-Math.PI / 2, 0, topsyBarCells(bar, true)[2]! - bar.at === 1 ? 0 : Math.PI / 2);
      ghost.position.set(x, 0.5, z);
      this.board.add(wall, ghost);
      this.bar = { wall, ghost };
    }

    // Balls: a glossy sphere (its band turns as it rolls), its mark facing the camera, its shadow, its loss ring.
    const r = cell * TOPSY_BALL_R;
    const sphere = new SphereGeometry(r, 32, 20);
    frame.board.starts.forEach((_, i) => {
      const root = new Group();
      const spin = new Mesh(
        sphere,
        this.own(new MeshPhysicalMaterial({ map: ballTexture(i), roughness: 0.25, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 })),
      );
      spin.castShadow = true;
      spin.position.y = r;
      // A fixed starting turn per ball, so their bands don't all line up.
      spin.quaternion.setFromAxisAngle(new Vector3(0.3, 1, 0.2).normalize(), i * 1.3);
      const mark = new Sprite(this.own(new SpriteMaterial({ map: markTexture(i, "#0a0c12", 0.62), transparent: true, depthWrite: false })));
      const shadow = new Mesh(new PlaneGeometry(r * 2.6, r * 2.6), this.own(new MeshBasicMaterial({ map: blobTexture(0.55), transparent: true, depthWrite: false })));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(r * 0.25, 0.4, r * 0.25);
      // The loss ring (the gallery's red halo round the square): a crisp ring with a soft glow round it.
      const loss = new Mesh(new RingGeometry(r * 1.16, r * 1.42, 40), this.own(new MeshBasicMaterial({ color: new Color(LOSS_RED), transparent: true, opacity: 0, depthWrite: false, side: DoubleSide })));
      loss.rotation.x = -Math.PI / 2;
      loss.position.y = 0.7;
      const glow = new Mesh(new RingGeometry(r * 0.95, r * 1.7, 40), this.own(new MeshBasicMaterial({ color: new Color(LOSS_RED), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })));
      glow.position.z = -0.2;
      loss.add(glow);
      root.add(shadow, loss, spin, mark);
      this.board.add(root);
      this.balls.push({ root, spin, mark, shadow, loss, base: spin.quaternion.clone(), rollStart: -1 });
    });
    if (this.host.software) liteMaterials(this.host.scene);
    this.built = { key: frame.key, S, board: frame.board };
  }

  draw(frame: Readonly<Topsy3dFrame>, size: CanvasSize, ratio: number, now: number): void {
    const S = Math.round(size.width);
    if (S <= 0) return;
    if (!this.built || this.built.key !== frame.key || this.built.S !== S || this.built.board !== frame.board) this.build(frame as Topsy3dFrame, S);
    const { cam } = topsyFit(S);
    const tip = tipAt(frame as Topsy3dFrame, now);
    this.tip.rotation.set(tip.rx, 0, tip.rz, "XYZ");
    // A tray turn (gravityRev 10), drawn a little smaller on the way round so its corners stay on the canvas.
    const turned = (-easeAt(frame.turns, now) * Math.PI) / 2;
    this.board.rotation.y = turned;
    this.board.scale.setScalar(1 / (Math.abs(Math.cos(turned)) + Math.abs(Math.sin(turned))));
    if (this.bar && frame.board.bar) {
      const b = frame.board.bar, at = easeAt(frame.bar, now);
      this.bar.wall.rotation.y = -((b.across ? 0 : 1) + b.dir * at) * (Math.PI / 2);
      (this.bar.ghost.material as MeshBasicMaterial).opacity = at > 0 ? 0 : 0.9;
      const lift = frame.barWaits ? 0.5 + 0.5 * Math.sin(now / 130) : 0;
      this.bar.wall.scale.set(1, 1 + 0.35 * lift, 1);
    }
    for (const s of this.switches) (s.ring.material as MeshBasicMaterial).opacity = frame.balls[s.ball] === TOPSY_HOME ? 0.25 : 1;
    const cell = boardGeometry(S).cell;
    const r = cell * TOPSY_BALL_R;
    const fin = finishAt(frame as Topsy3dFrame, now);
    // The mark faces the camera: the eye in the board's frame (the board tips and is zoomed; the camera doesn't move).
    this.tip.updateMatrixWorld();
    const inv = new Matrix4().copy(this.board.matrixWorld).invert();
    const eyeLocal = new Vector3(...(cam.pose.eye as [number, number, number])).applyMatrix4(inv);
    const toEye = new Vector3();
    this.balls.forEach((b, i) => {
      const at = ballAt(frame as Topsy3dFrame, S, i, now);
      b.root.position.set(at.x, 0, at.z);
      // Rolling: the turn since the roll began is the distance over the radius about the axis across the roll.
      const m = frame.motions[i];
      if (m && m.startMs !== b.rollStart) {
        b.base.copy(b.spin.quaternion);
        b.rollStart = m.startMs;
      }
      if (m && at.rolled > 0) {
        tmpAxis.set(at.dir[0], 0, at.dir[1]).cross(UP).negate().normalize();
        tmpQ.setFromAxisAngle(tmpAxis, at.rolled / r);
        b.spin.quaternion.copy(tmpQ).multiply(b.base);
      }
      // Sinking home: the ball drops into its pocket, smaller and darker.
      const s = 1 - 0.38 * at.sink;
      b.spin.scale.setScalar(s);
      b.spin.position.y = r * s - r * 0.55 * at.sink;
      (b.shadow.material as MeshBasicMaterial).opacity = 1 - at.sink;
      // The mark is a sprite (it always faces the camera), just in front of the ball's face toward the eye.
      b.mark.scale.setScalar(r * 1.05 * s);
      toEye.set(eyeLocal.x - at.x, eyeLocal.y - b.spin.position.y, eyeLocal.z - at.z).normalize();
      b.mark.position.copy(toEye).multiplyScalar(r * s * 1.03);
      b.mark.position.y += b.spin.position.y;
      const out = frame.balls[i] !== TOPSY_HOME;
      (b.loss.material as MeshBasicMaterial).opacity = out ? fin.loss : 0;
      const halo = b.loss.children[0] as Mesh | undefined;
      if (halo) (halo.material as MeshBasicMaterial).opacity = out ? 0.4 * fin.loss : 0;
      b.loss.scale.setScalar(out ? 0.8 + 0.2 * fin.loss : 1);
    });
    // The loss dims the board (face and blocks) under the red rings, as the gallery's veil.
    for (const m of this.dimmed) {
      const mat = m.material as MeshStandardMaterial;
      if (!mat.color) continue;
      let base = this.dimBase.get(m);
      if (!base) this.dimBase.set(m, (base = mat.color.clone()));
      mat.color.copy(base).multiplyScalar(1 - LOSS_DIM * fin.loss);
    }
    this.flares.forEach((f, i) => {
      const home = frame.balls[i] === TOPSY_HOME;
      (f.material as MeshBasicMaterial).opacity = home ? fin.win : 0;
      f.scale.setScalar(1 + 0.15 * fin.win);
    });
    this.host.setCamera(cam);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(): void {
    /* Nothing over the board: its figures are the frame's. */
  }

  dispose(): void {
    this.clear();
    this.disposeLights();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<Topsy3dFrame> = {
  supports: (frame) => !!frame && Array.isArray(frame.balls),
  preload: () => Promise.resolve(),
  async create(canvasEl, _frame, onLost) {
    const host = createHost(canvasEl, onLost, { alpha: true });
    if (!host) return null;
    return new TopsyView(host);
  },
};
