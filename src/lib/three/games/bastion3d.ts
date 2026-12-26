/**
 * Iron Wall's 3D view (the Action redesign build, 18 Dec 2026; the signed Action gallery #712, rounds 3–5,
 * `02-iron-wall.html`; display only, never read by the sim, every tank-shooter revision from bastionRev 5).
 *
 * First person from the wall through today's view exactly (bastion3dLayout.ts): a pinhole camera 410 px above the
 * road, level, so every ground point lands where today's renderer draws it. Three.js draws the field, the asphalt road
 * with its edge lines, worn tyre lanes and dashed dividers (three lanes at Normal, four from Hard), and the gallery's
 * ruined town up both sides of the road to about 9,000 deep (shelled houses with gable and flat roofs, roof holes,
 * dark windows, a few burning with smoke columns), lit by a low sun from the left and hazing towards the sand with
 * distance; behind it, today's sky, skyline and fort line, and below the wall line today's parapet, painted by today's
 * renderer as the scene's background. The overlay is today's renderer for everything that collides or reads (tanks on
 * the sim's own rectangles, the weak spot, drones, shells, impacts, the gun, the crosshair, the HUD and panel), so what
 * the player sees is what the sim hits, and the stage's aim mapping is unchanged.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Material,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { BASTION_REV_LADDER, bastionLaneXs, bastionLanesOf, bastionStdParts, bastionTankScore, type BastionTankState } from "@/lib/arcade/bastionTank";
import { drawRunBankedCard, runBankedSpan } from "@/lib/arcade/runBankedCard.renderer";
import { bastionBigMuzzle, drawBastionOverWorld, paintBastionBackdrop, paintBastionBigGun, paintBastionBrick } from "@/lib/arcade/bastionTank.renderer";
import { BT2_HORIZON_Y, BT2_WORLD_H, BT2_WORLD_W } from "@/lib/arcade/bastionTank";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { BT_END_HOLD_MS } from "@/lib/arcade/bastionLook";
import { ironBrushes, type IronNear } from "@/lib/arcade/ironBrushes.renderer.js";
import { isBastionValley } from "@/lib/duel/bastion";
import { createHost } from "../host";
import { liteMaterials } from "../lighting";
import type { CameraMatrices } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { bt3dCamera, bt3dDepth, bt3dTown, BT3D_F, BT3D_FAR, BT3D_ROAD_HALF, BT3D_TOWN_Z, type Bt3dBlock } from "./bastion3dLayout";

/* Colours: 3D game art, never page chrome. Each setting's (clear, desert, storm) field near and far, asphalt and haze. */
const FIELD = [
  ["#5A4B37", "#776448"],
  ["#8C7050", "#BC9868"],
  ["#43342A", "#6A4F38"],
] as const; // design-lint-ignore: 3D game art
const ASPHALT = [
  ["#6E7177", "#8C9096"],
  ["#71685A", "#958A74"],
  ["#57504D", "#6F6764"],
] as const; // design-lint-ignore: 3D game art
const HAZE = ["#7890A0", "#E8C28A", "#46302C"] as const; // design-lint-ignore: 3D game art
const LINE = "#EAE6DA"; // design-lint-ignore: 3D game art
const WALLS = ["#C9B08C", "#B89A74", "#D6C2A0", "#A88A66"] as const; // design-lint-ignore: 3D game art
const ROOFS = ["#B8A488", "#A89478", "#8E4A34", "#C4B294"] as const; // design-lint-ignore: 3D game art
const SUN = "#FFE6B8"; // design-lint-ignore: 3D game art
const SKY_FILL = "#E8B888"; // design-lint-ignore: 3D game art
/** The setting the 3D view holds all run: the gallery's dusty sunset (desert, 1). */
const BT3D_SETTING = 1;
const GROUND_FILL = "#5A4632"; // design-lint-ignore: 3D game art

/** The finish's moment (the gallery's 4.4 s) plays in this many ms; RUN BANKED fills the rest of the 1.8 s end hold (0.8 s: it counts up, then holds finished). */
export const BT3D_FINISH_MS = 1000;

/**
 * bastionRev 7's near wall and gun in the finish (Joe's review round 2 of #762): play's brick wall from the wall line to
 * the bottom and the gun mounted there, in place of the gallery's parapet, home turret and navy panel.
 */
const BT3D_NEAR: IronNear = {
  wall: (ctx, v) => paintBastionBrick(ctx, v.x0, v.x1, v.y1 + 2),
  gun: (ctx, aimX, aimY, _t, recoil, flash) => paintBastionBigGun(ctx, aimX, aimY, recoil * 6, flash),
  panel: () => {},
  muzzle: (aimX, aimY) => {
    const m = bastionBigMuzzle(aimX, aimY);
    return { X: m.x + m.ux * 12, Y: m.y + m.uy * 12 };
  },
};

/** The field's half width out to the sides, px at the wall (well past the screen's edge at the town's far end). */
const FIELD_HALF = 6000;

/** A wall face's texture: plaster with empty dark windows, a lit sill on each, scorch at the foot (tiles across). */
function wallTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#FFFFFF"; // design-lint-ignore: 3D game art
  g.fillRect(0, 0, 128, 128);
  // Plaster grain.
  let s = 0x51ed27;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1000) / 1000;
  };
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(80,60,40,${(0.04 + rnd() * 0.08).toFixed(3)})`;
    g.fillRect(rnd() * 128, rnd() * 128, 2, 2);
  }
  // Two floors of two windows.
  for (const y of [22, 74]) {
    for (const x of [20, 76]) {
      g.fillStyle = "#1E1814"; // design-lint-ignore: 3D game art
      g.fillRect(x, y, 32, 34);
      g.fillStyle = "rgba(255,236,200,0.65)";
      g.fillRect(x - 2, y + 34, 36, 3);
    }
  }
  // Scorch at the foot.
  const foot = g.createLinearGradient(0, 100, 0, 128);
  foot.addColorStop(0, "rgba(40,30,22,0)");
  foot.addColorStop(1, "rgba(40,30,22,0.45)");
  g.fillStyle = foot;
  g.fillRect(0, 100, 128, 28);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** A soft smoke puff for the columns. */
function smokeTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(70,62,56,0.85)");
  grad.addColorStop(0.6, "rgba(70,62,56,0.35)");
  grad.addColorStop(1, "rgba(70,62,56,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A quad strip on the ground between depths z0 and z1 (world px), from x0 to x1 (px at the wall), coloured near → far. */
function groundQuad(x0: number, x1: number, z0: number, z1: number, near: string, far: string, h = 0, steps = 24): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const cn = new Color(near), cf = new Color(far);
  for (let k = 0; k < steps; k++) {
    const za = z0 + ((z1 - z0) * k) / steps, zb = z0 + ((z1 - z0) * (k + 1)) / steps;
    const da = -bt3dDepth(za), db = -bt3dDepth(zb);
    const ca = cn.clone().lerp(cf, k / steps), cb = cn.clone().lerp(cf, (k + 1) / steps);
    pos.push(x0, h, da, x1, h, da, x1, h, db, x0, h, da, x1, h, db, x0, h, db);
    for (const c of [ca, ca, cb, ca, cb, cb]) col.push(c.r, c.g, c.b);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** A gable roof's prism (unit: 1 wide across x, 1 long along z, 1 tall, ridge along z), sitting on y = 0. */
function gableGeometry(): BufferGeometry {
  const p = [
    // two slopes
    -0.5, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, -0.5, -0.5, 0, -0.5,
    0.5, 0, 0.5, 0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5,
    // two gable ends
    -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5,
  ];
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

class BastionView implements ThreeView<BastionTankState> {
  private readonly owned: { dispose(): void }[] = [];
  private cam: CameraMatrices | null = null;
  private backdrop: { canvas: HTMLCanvasElement; texture: CanvasTexture; key: string } | null = null;
  private groundKey = "";
  private readonly ground: Mesh[] = [];
  private readonly smoke: Sprite[] = [];
  private readonly smokeBase: { x: number; y: number; z: number; s: number; k: number }[] = [];

  constructor(private readonly host: NonNullable<ReturnType<typeof createHost>>, state: Readonly<BastionTankState>) {
    const scene = host.scene;
    scene.background = new Color(SKY_FILL);
    // A low sun from the left and a warm sky fill (the gallery's light on the town).
    const sun = new DirectionalLight(new Color(SUN), 2.1);
    sun.position.set(-3000, 2600, -4000);
    sun.target.position.set(0, 0, -6000);
    scene.add(sun, sun.target);
    scene.add(new HemisphereLight(new Color(SKY_FILL), new Color(GROUND_FILL), 1.1));
    this.buildTown();
    this.placeGround(state);
    this.paintBackdrop(state);
  }

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }

  /** Today's backdrop (sky, skyline, the wall below 600) as the scene's background, repainted when its setting turns. */
  private paintBackdrop(state: Readonly<BastionTankState>): void {
    if (typeof document === "undefined") return;
    // Joe's review of #762: the play view in the gallery's warm dusty sunset with its smoke plumes (round 3's iron3.sky
    // and ranges), all run. The smoke drifts on the round's tick, the sky repainted 4 times a second (display only).
    const still = reducedMotion();
    const step = still ? 0 : Math.floor(state.tick / 15);
    const key = `sunset:${bastionLanesOf(state as BastionTankState)}:${state.rev >= BASTION_REV_LADDER ? 1 : 0}:${state.big === 1 ? 1 : 0}:${step}`;
    if (this.backdrop?.key === key) return;
    if (!this.backdrop) {
      const canvas = document.createElement("canvas");
      canvas.width = BT2_WORLD_W * 2;
      canvas.height = BT2_WORLD_H * 2;
      const texture = this.own(new CanvasTexture(canvas));
      texture.colorSpace = SRGBColorSpace;
      this.backdrop = { canvas, texture, key: "" };
    }
    const g = this.backdrop.canvas.getContext("2d");
    if (!g) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    paintBastionBackdrop(g, state as BastionTankState, BT3D_SETTING);
    // The gallery's sky above the horizon: drawn with its horizon at 190, the view's (BT_VIEW_HORIZON); the backdrop
    // keeps the sim's 250, so it goes in 60 px lower (BT_VIEW_SKY_SHIFT).
    const I3 = ironBrushes.iron3;
    g.save();
    g.beginPath();
    g.rect(0, 0, BT2_WORLD_W, BT2_HORIZON_Y + 2);
    g.clip();
    g.translate(0, BT2_HORIZON_Y - I3.HY);
    const v = I3.view(BT2_WORLD_W, BT2_WORLD_H);
    I3.sky(g, v, step * 0.25);
    I3.ranges(g, v);
    g.restore();
    this.backdrop.key = key;
    this.backdrop.texture.needsUpdate = true;
    this.host.scene.background = this.backdrop.texture;
  }

  /** The field, the road, its edge lines, tyre lanes and dashes (rebuilt when the setting or the lane count changes). */
  private placeGround(state: Readonly<BastionTankState>): void {
    const setting = BT3D_SETTING;
    const lanes = bastionLanesOf(state as BastionTankState);
    const key = `${setting}:${lanes}`;
    if (key === this.groundKey) return;
    this.groundKey = key;
    for (const m of this.ground) {
      m.geometry.dispose();
      (m.material as Material).dispose();
      this.host.scene.remove(m);
    }
    this.ground.length = 0;
    const add = (g: BufferGeometry, mat: Material) => {
      const m = new Mesh(g, mat);
      m.frustumCulled = false;
      this.ground.push(m);
      this.host.scene.add(m);
    };
    const vc = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    const top = BT3D_TOWN_Z * 1.5;
    const [fn, ff] = FIELD[setting]!;
    add(groundQuad(-FIELD_HALF, FIELD_HALF, 0, top, fn, ff, 0, 40), vc());
    const [an, af] = ASPHALT[setting]!;
    add(groundQuad(-BT3D_ROAD_HALF, BT3D_ROAD_HALF, 0, top, an, af, 0.5, 40), vc());
    const paint = new MeshBasicMaterial({ color: new Color(LINE), transparent: true, opacity: 0.85 });
    // Solid worn edge lines just inside the road's edges.
    for (const side of [-1, 1]) add(groundQuad(side * (BT3D_ROAD_HALF - 10), side * (BT3D_ROAD_HALF - 4), 0, top, LINE, LINE, 1), paint.clone());
    // Worn tyre lanes either side of each lane's centre, and dashed dividers between lanes.
    const laneX = bastionLaneXs(lanes);
    const tyre = new MeshBasicMaterial({ color: new Color("#000000"), transparent: true, opacity: 0.12 }); // design-lint-ignore: 3D game art
    for (const x of laneX) for (const d of [-22, 22]) add(groundQuad(x + d - 7, x + d + 7, 0, top, "#000000", "#000000", 0.8), tyre.clone()); // design-lint-ignore: 3D game art
    for (let k = 0; k < laneX.length - 1; k++) {
      const x = (laneX[k]! + laneX[k + 1]!) / 2;
      for (let z = 6; z < 2600; z += 64) add(groundQuad(x - 3, x + 3, z, z + 30, LINE, LINE, 1, 2), paint.clone());
    }
    paint.dispose();
    tyre.dispose();
    // Haze towards the far end (the town hazes towards the sand colour, the gallery's round 5).
    this.host.scene.fog = new Fog(new Color(HAZE[setting]), bt3dDepth(900), bt3dDepth(BT3D_TOWN_Z) * 1.05);
  }

  /** The ruined town: instanced walls, gable and flat roofs, roof holes, and smoke over the burning houses. */
  private buildTown(): void {
    const town = bt3dTown();
    const wallTex = wallTexture();
    if (wallTex) this.own(wallTex);
    const box = this.own(new BoxGeometry(1, 1, 1));
    box.translate(0, 0.5, 0);
    const gable = this.own(gableGeometry());
    const wallMat = this.own(new MeshStandardMaterial({ color: 0xffffff, map: wallTex, roughness: 0.92, metalness: 0 }));
    const roofMat = this.own(new MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, flatShading: true }));
    const holeMat = this.own(new MeshBasicMaterial({ color: new Color("#140F0C") })); // design-lint-ignore: 3D game art
    const walls = new InstancedMesh(box, wallMat, town.length);
    const gables = new InstancedMesh(gable, roofMat, town.length);
    const flats = new InstancedMesh(box, roofMat, town.length);
    const holes = new InstancedMesh(box, holeMat, town.length);
    const m = new Matrix4();
    const q = new Quaternion();
    const v = new Vector3();
    const sc = new Vector3();
    const c = new Color();
    let nw = 0, ng = 0, nf = 0, nh = 0;
    const smokeTex = smokeTexture();
    if (smokeTex) this.own(smokeTex);
    for (const b of town) {
      const x0 = b.side * b.out, x1 = b.side * (b.out + b.w);
      const cx = (x0 + x1) / 2;
      const d0 = bt3dDepth(b.z0), d1 = bt3dDepth(b.z1);
      const cz = -(d0 + d1) / 2, len = d1 - d0;
      // The scene's depth stretches with distance (D = F / S): a block's height and width stay in px at the wall.
      q.identity();
      m.compose(v.set(cx, 0, cz), q, sc.set(b.w, b.h, len));
      walls.setMatrixAt(nw, m);
      walls.setColorAt(nw++, c.set(WALLS[b.tone]!));
      if (b.roof === 2) {
        m.compose(v.set(cx, b.h, cz), q, sc.set(b.w * 1.02, 6, len * 1.02));
        flats.setMatrixAt(nf, m);
        flats.setColorAt(nf++, c.set(ROOFS[(b.tone + 2) % 4]!));
      } else {
        if (b.roof === 1) q.setFromAxisAngle(v.set(0, 1, 0), Math.PI / 2);
        const across = b.roof === 1 ? len : b.w, along = b.roof === 1 ? b.w : len;
        m.compose(v.set(cx, b.h, cz), q, sc.set(across * 1.06, b.h * 0.45, along * 1.02));
        gables.setMatrixAt(ng, m);
        gables.setColorAt(ng++, c.set(ROOFS[b.tone]!));
        q.identity();
      }
      if (b.holed) {
        m.compose(v.set(cx + b.side * b.w * 0.1, b.h + (b.roof === 2 ? 3.5 : b.h * 0.16), cz), q, sc.set(b.w * 0.32, b.h * 0.12, len * 0.3));
        holes.setMatrixAt(nh++, m);
      }
      if (b.fire && smokeTex && this.smoke.length < 24) {
        for (let k = 0; k < 4; k++) {
          const sp = new Sprite(new SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, fog: true }));
          const size = (b.w * 0.9 + k * b.w * 0.35) * (len / Math.max(1, b.w)) ** 0;
          this.smokeBase.push({ x: cx, y: b.h * (1.2 + k * 0.9), z: cz, s: size, k });
          sp.scale.setScalar(size);
          this.smoke.push(sp);
          this.host.scene.add(sp);
          this.owned.push(sp.material);
        }
      }
    }
    for (const [mesh, n] of [[walls, nw], [gables, ng], [flats, nf], [holes, nh]] as const) {
      mesh.count = n;
      mesh.frustumCulled = false;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.host.scene.add(mesh);
    }
  }

  draw(state: Readonly<BastionTankState>, size: CanvasSize, ratio: number, _nowMs: number): void {
    const W = size.width, H = size.height;
    this.paintBackdrop(state);
    this.placeGround(state);
    // The smoke columns rise and drift on the round's tick (display only).
    const t = state.tick / 60;
    this.smoke.forEach((sp, i) => {
      const b = this.smokeBase[i]!;
      const rise = ((t * 0.12 + b.k * 0.25) % 1) * b.s * 1.6;
      sp.position.set(b.x + Math.sin(t * 0.5 + i) * b.s * 0.15 + rise * 0.3, b.y + rise, b.z);
      (sp.material as SpriteMaterial).opacity = 0.75 * (1 - ((t * 0.12 + b.k * 0.25) % 1) * 0.6);
    });
    this.cam = bt3dCamera(W, H);
    if (this.host.software) liteMaterials(this.host.scene);
    this.host.setCamera(this.cam);
    this.host.render(W, H, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<BastionTankState>, size: CanvasSize): void {
    if (state.ended !== 0) {
      this.finish(ctx, state, size);
      return;
    }
    this.endAt = -1;
    this.shade = 0;
    ctx.save();
    ctx.scale(size.width / BT2_WORLD_W, size.height / BT2_WORLD_H);
    drawBastionOverWorld(ctx, state as BastionTankState, { width: BT2_WORLD_W, height: BT2_WORLD_H });
    ctx.restore();
  }

  /** When the run's end was first drawn (performance clock; −1 while it runs). */
  private endAt = -1;
  /** The finish's dim over the world now (the stage dims the scene below the world with it). */
  private shade = 0;

  finishShade(): number {
    return this.shade;
  }

  /**
   * The gallery's in-world finish (round 4's fin4.iron): a win (the base stands) is the last heavy taking a shell in its
   * weak spot and burning as the battle smoke clears; a loss (the base fell) is the heavy's shell cracking the parapet,
   * a shake and a red edge. Its 4.4 s moment plays in BT3D_FINISH_MS, then the field dims under RUN BANKED, inside the
   * stage's end hold (BT_END_HOLD_MS, 1.8 s). Display only: the sim's last state is never stepped.
   */
  private finish(ctx: CanvasRenderingContext2D, state: Readonly<BastionTankState>, size: CanvasSize): void {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (this.endAt < 0) this.endAt = now;
    const age = reducedMotion() ? BT_END_HOLD_MS : now - this.endAt;
    const W = size.width, H = size.height;
    ctx.save();
    // bastionRev 7 (Joe's review round 2): the finish draws play's brick wall to the bottom and the gun mounted there.
    const near: IronNear | undefined = state.big === 1 ? BT3D_NEAR : undefined;
    ironBrushes.fin4.iron({ ctx, W, H }, Math.min(ironBrushes.fin4.MOMENT, (age / BT3D_FINISH_MS) * ironBrushes.fin4.MOMENT), state.base > 0, near);
    ctx.restore();
    this.shade = 0;
    if (age >= BT3D_FINISH_MS) {
      const dim = 0.62 * Math.min(1, (age - BT3D_FINISH_MS) / 150);
      this.shade = dim;
      // The gallery's dim (rgba(7,7,10) to 0.62) under the RUN BANKED card: the eyebrow, each part, the score.
      ctx.save();
      ctx.fillStyle = `rgba(7,7,10,${dim.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      const outcome = state.ended === 2 ? "wall breached" : state.ended === 3 ? "every wave cleared" : "base held";
      const parts = bastionStdParts(state as BastionTankState) ?? [];
      drawRunBankedCard(ctx, { look: "action", line: `Iron Wall · ${outcome}`, parts, score: bastionTankScore(state as BastionTankState), loss: state.ended === 2 }, W, H, 1, age - BT3D_FINISH_MS, runBankedSpan(BT_END_HOLD_MS, BT3D_FINISH_MS));
      ctx.restore();
    }
  }

  dispose(): void {
    for (const m of this.ground) {
      m.geometry.dispose();
      (m.material as Material).dispose();
    }
    for (const o of this.owned) o.dispose();
    this.host.dispose();
  }
}

/** Whether a state is drawn in 3D: the tank shooter on the ladder's skyline (bastionRev 5 on), today's view. */
export function bastion3dSupports(state: Readonly<BastionTankState>): boolean {
  return typeof state.rev === "number" && state.rev >= BASTION_REV_LADDER && Array.isArray(state.tanks);
}

/** The view on a given host (three-bastion-check draws recorded runs on a host with no renderer). */
export function bastionViewOn(host: NonNullable<ReturnType<typeof createHost>>, state: Readonly<BastionTankState>): ThreeView<BastionTankState> {
  return new BastionView(host, state);
}

export const threeView: ThreeViewModule<BastionTankState> = {
  supports: bastion3dSupports,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (!bastion3dSupports(state)) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    // River Valley (bastionRev 8) has its own signed look, in a chunk only its rounds load.
    if (isBastionValley(state.rev)) return (await import("./bastionValley3d")).createValleyView(host, canvas) as never;
    return new BastionView(host, state);
  },
};

export { BT3D_F, BT3D_FAR };
export type { Bt3dBlock, Texture };
