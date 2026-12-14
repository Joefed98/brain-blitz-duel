/**
 * Pull!'s 3D view (the Speed redesign, clayRev 13; display only, never read by the sim).
 *
 * First person at the shooting station (Joe's gallery #718 round 4): the range (today's scenery, lit as a bright day:
 * clayShootArt's paintRange) stands behind lit 3D clays, and the mockup's double-barrel (ClayGun) lies over the bottom
 * of the view, breaking open while it reloads. The camera looks
 * straight down −z with an off-axis frustum whose window on the plane z = 0 is exactly the sim's world box, so a clay
 * at world (x, y) is drawn at the same screen point as the 2D renderer draws it and every tap maps exactly as before
 * (the stage's pointer mapping is unchanged). The shot zones, birds, shatters, puffs and tags
 * stay the 2D renderer's, drawn over this view (withClayOverlayOnly).
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type BufferGeometry,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { CLAY_CONFIG, CLAY_FLYING, CLAY_KIND_GOLD, CLAY_W, clayBarrelOf, clayGravity, clayWorldH, type ClayState } from "@/lib/arcade/clayShoot";
import { drawClayWithFx } from "@/lib/arcade/clayShoot.renderer";
import { CLAY_RANGE_HORIZON, clayScenery, withClayOverlayOnly } from "@/lib/arcade/clayShootArt.renderer";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type PropSet } from "../loader";
import { invert, mul, type CameraMatrices, type Mat4 } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { CLAYSHOOT_3D_URL } from "./clayshoot3d.data";

/** The eye's distance from the world plane, world px: the field's depth. */
export const CLAY3D_EYE_DIST = 620;
/** The eye's height: the range's horizon, as a share of the world's height from its top (paintRange's). */
export const CLAY3D_HORIZON = CLAY_RANGE_HORIZON;
/** The drawn clay's radius, px: the 2D renderer's body (CLAY_CONFIG.clayRadius), so the hit zone keeps its art. */
export const CLAY3D_R = CLAY_CONFIG.clayRadius;
const FAR = 14000;
/** How far behind the clays' plane the painted range stands, px. */
const BACK = 2000;

/** The off-axis camera whose window on z = 0 is the world box [0, W] × [0, H] (three's y is −world y). */
export function clayCamera(worldH: number, width: number, height: number): CameraMatrices {
  const ex = CLAY_W / 2;
  const ey = -worldH * CLAY3D_HORIZON;
  const d = CLAY3D_EYE_DIST;
  const n = 4;
  const l = ((0 - ex) * n) / d;
  const r = ((CLAY_W - ex) * n) / d;
  const b = ((-worldH - ey) * n) / d;
  const t = ((0 - ey) * n) / d;
  const proj = new Float64Array(16);
  proj[0] = (2 * n) / (r - l);
  proj[5] = (2 * n) / (t - b);
  proj[8] = (r + l) / (r - l);
  proj[9] = (t + b) / (t - b);
  proj[10] = -(FAR + n) / (FAR - n);
  proj[11] = -1;
  proj[14] = (-2 * FAR * n) / (FAR - n);
  const view = new Float64Array(16);
  view[0] = view[5] = view[10] = view[15] = 1;
  view[12] = -ex;
  view[13] = -ey;
  view[14] = -d;
  const viewProj = mul(proj as Mat4, view as Mat4);
  return { view, proj, viewProj, invViewProj: invert(viewProj), width, height, pose: { eye: [ex, ey, d], target: [ex, ey, 0], up: [0, 1, 0], fovY: 0 } };
}

/** Where a world point (x, y) on the clays' plane lands on screen, px (the check's measure: the 2D renderer's place). */
export function clayScreenAt(worldH: number, size: CanvasSize, x: number, y: number): { x: number; y: number } {
  const cam = clayCamera(worldH, size.width, size.height);
  const m = cam.viewProj;
  const X = x;
  const Y = -y;
  const cx = m[0]! * X + m[4]! * Y + m[12]!;
  const cy = m[1]! * X + m[5]! * Y + m[13]!;
  const cw = m[3]! * X + m[7]! * Y + m[15]!;
  return { x: ((cx / cw + 1) / 2) * size.width, y: ((1 - cy / cw) / 2) * size.height };
}

const CLAY_ORANGE = "#F07A2A"; // design-lint-ignore: 3D game art
const CLAY_GOLD = "#F2C75C"; // design-lint-ignore: 3D game art

class ClayView implements ThreeView<ClayState> {
  private readonly disposeLights: () => void;
  private readonly owned: { dispose(): void }[] = [];
  private readonly clays: Mesh[] = [];
  private backdrop: Mesh | null = null;
  private backdropKey = "";
  private worldH = 0;
  private cam: CameraMatrices | null = null;
  private camKey = "";

  constructor(
    private readonly host: NonNullable<ReturnType<typeof createHost>>,
    props: PropSet,
    state: Readonly<ClayState>,
  ) {
    const scene = host.scene;
    this.worldH = clayWorldH(state);
    this.disposeLights = applyLighting(host.renderer, scene, "studio", 1400);
    scene.background = new Color("#D3E0EA"); // design-lint-ignore: 3D game art (the haze, behind everything)

    // The clays: a pool of lit discs, each the 2D body's size on the plane z = 0.
    const clay = props.get("clay");
    const clayGeo: BufferGeometry = clay ? clay.geometry.clone() : new BoxGeometry(2, 0.3, 2);
    if (clay) clayGeo.rotateX(Math.PI / 2);
    this.owned.push(clayGeo);
    const orange = new MeshStandardMaterial({ color: new Color(CLAY_ORANGE), roughness: 0.5 });
    const gold = new MeshStandardMaterial({ color: new Color(CLAY_GOLD), roughness: 0.25, metalness: 0.7 });
    this.owned.push(orange, gold);
    for (let i = 0; i < state.status.length; i++) {
      const mesh = new Mesh(clayGeo, state.schedule.kind[i] === CLAY_KIND_GOLD ? gold : orange);
      mesh.scale.setScalar(CLAY3D_R);
      mesh.visible = false;
      scene.add(mesh);
      this.clays.push(mesh);
    }
    if (host.software) liteMaterials(scene);
  }

  /**
   * The range behind the clays: clayRev 13's painted scenery (the 2D view's own, clayShootArt's paintRange) on a plane
   * BACK px behind the clays' plane, sized so it fills the world window exactly as the 2D view draws it.
   */
  private placeBackdrop(width: number, height: number): void {
    const key = `${width}x${height}`;
    if (key === this.backdropKey) return;
    this.backdropKey = key;
    const art = clayScenery(Math.round(width * 2), Math.round(height * 2), this.worldH, true) as HTMLCanvasElement | null;
    if (!art) return;
    if (this.backdrop) {
      this.host.scene.remove(this.backdrop);
      (this.backdrop.material as MeshBasicMaterial).map?.dispose();
      (this.backdrop.material as MeshBasicMaterial).dispose();
      this.backdrop.geometry.dispose();
    }
    const tex = new CanvasTexture(art);
    tex.colorSpace = SRGBColorSpace;
    const k = (CLAY3D_EYE_DIST + BACK) / CLAY3D_EYE_DIST;
    const ex = CLAY_W / 2;
    const ey = -this.worldH * CLAY3D_HORIZON;
    const geo = new PlaneGeometry(CLAY_W * k, this.worldH * k);
    const mat = new MeshBasicMaterial({ map: tex, depthWrite: false, toneMapped: false });
    const plane = new Mesh(geo, mat);
    // The window's centre (W/2, −H/2 on z = 0) carried back along the ray from the eye.
    plane.position.set(ex + (CLAY_W / 2 - ex) * k, ey + (-this.worldH / 2 - ey) * k, -BACK);
    plane.renderOrder = -2;
    this.host.scene.add(plane);
    this.backdrop = plane;
  }

  draw(state: Readonly<ClayState>, size: CanvasSize, ratio: number): void {
    const worldH = clayWorldH(state);
    const key = `${worldH}:${size.width}x${size.height}`;
    if (key !== this.camKey) {
      this.cam = clayCamera(worldH, size.width, size.height);
      this.camKey = key;
    }
    this.placeBackdrop(size.width, size.height);
    // Clays where the 2D renderer draws them: one tick ahead (the tick a tap made now is judged on).
    const ahead = 1;
    for (let i = 0; i < this.clays.length; i++) {
      const mesh = this.clays[i]!;
      const flying = state.status[i] === CLAY_FLYING;
      mesh.visible = flying;
      if (!flying) continue;
      const vy = state.vy[i]! + clayGravity(state) * ahead;
      const x = (state.x[i]! + state.schedule.vx[i]! * ahead) / 256;
      const y = (state.y[i]! + vy * ahead) / 256;
      mesh.position.set(x, -y, 0);
      // Tipped towards the eye so the dome shows as the 2D body does (its height 0.55 of its width, whatever the
      // ray's angle up from the eye); spinning in flight about its own axis.
      const up = Math.atan((worldH * CLAY3D_HORIZON - y) / CLAY3D_EYE_DIST);
      mesh.rotation.set(0.583 + up, (state.tick * 0.35 + i) % (Math.PI * 2), 0, "XYZ");
    }
    if (this.cam) this.host.setCamera(this.cam);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<ClayState>, size: CanvasSize): void {
    withClayOverlayOnly(() => drawClayWithFx(ctx, state as ClayState, size));
  }

  dispose(): void {
    if (this.backdrop) {
      (this.backdrop.material as MeshBasicMaterial).map?.dispose();
    }
    for (const o of this.owned) o.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<ClayState> = {
  supports: (state) => clayBarrelOf(state) !== null,
  preload: () =>
    loadProps(CLAYSHOOT_3D_URL).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    if (clayBarrelOf(state) === null) return null;
    const props = await loadProps(CLAYSHOOT_3D_URL);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new ClayView(host, props, state);
  },
};
