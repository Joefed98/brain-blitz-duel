/**
 * Pull!'s 3D view (the Speed redesign, clayRev 13; display only, never read by the sim).
 *
 * First person at the shooting station: the sky and field run away to the horizon, the trap house sits out on the
 * grass, and the double-barrel lies along the bottom of the view, breaking open while it reloads. The camera looks
 * straight down −z with an off-axis frustum whose window on the plane z = 0 is exactly the sim's world box, so a clay
 * at world (x, y) is drawn at the same screen point as the 2D renderer draws it and every tap maps exactly as before
 * (the stage's pointer mapping is unchanged). Everything behind that plane is scenery; the gun is in front of it, in
 * the bottom strip the 2D stage keeps for the gun (CLAY_GUN_ZONE). The shot zones, birds, shatters, puffs and tags
 * stay the 2D renderer's, drawn over this view (withClayOverlayOnly).
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { CLAY_CONFIG, CLAY_FLYING, CLAY_KIND_GOLD, CLAY_W, clayBarrelOf, clayGravity, clayWorldH, type ClayState } from "@/lib/arcade/clayShoot";
import { drawClayWithFx } from "@/lib/arcade/clayShoot.renderer";
import { withClayOverlayOnly } from "@/lib/arcade/clayShootArt.renderer";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type PropSet } from "../loader";
import { invert, mul, type CameraMatrices, type Mat4 } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { CLAYSHOOT_3D_URL } from "./clayshoot3d.data";

/** The eye's distance from the world plane, world px: the field's depth. */
export const CLAY3D_EYE_DIST = 620;
/** The horizon, as a share of the world's height from its top. */
export const CLAY3D_HORIZON = 0.8;
/** The drawn clay's radius, px: the 2D renderer's body (CLAY_CONFIG.clayRadius), so the hit zone keeps its art. */
export const CLAY3D_R = CLAY_CONFIG.clayRadius;
const FAR = 14000;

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

function canvasTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

const SKY_TOP = "#1C4774"; // design-lint-ignore: 3D game art
const SKY_MID = "#3A78AE"; // design-lint-ignore: 3D game art
const SKY_LOW = "#9CC6E2"; // design-lint-ignore: 3D game art
const SKY_HAZE = "#D8E8EE"; // design-lint-ignore: 3D game art
const GRASS_A = "#4E8A3A"; // design-lint-ignore: 3D game art
const GRASS_B = "#5E9C45"; // design-lint-ignore: 3D game art
const TREE = "#24452B"; // design-lint-ignore: 3D game art
const TREE_FAR = "#3D6152"; // design-lint-ignore: 3D game art
const CLAY_ORANGE = "#F07A2A"; // design-lint-ignore: 3D game art
const CLAY_GOLD = "#F2C75C"; // design-lint-ignore: 3D game art

class ClayView implements ThreeView<ClayState> {
  private readonly disposeLights: () => void;
  private readonly owned: { dispose(): void }[] = [];
  private readonly clays: Mesh[] = [];
  private readonly gun = new Group();
  private readonly barrels = new Group();
  private readonly shells: Mesh[] = [];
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
    const H = this.worldH;
    const groundY = -H; // the field meets the plane at the world's bottom edge
    this.disposeLights = applyLighting(host.renderer, scene, "studio", 1400, { centre: [CLAY_W / 2, groundY, -400], half: 900, mapSize: 1024, radius: 4 });

    // The sky: a far wall painted deep blue overhead to a pale haze at the horizon, with a soft sun.
    const skyTex = canvasTexture(64, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, SKY_TOP);
      g.addColorStop(0.45, SKY_MID);
      g.addColorStop(0.73, SKY_LOW);
      g.addColorStop(0.86, SKY_HAZE);
      g.addColorStop(1, SKY_HAZE);
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 512);
    });
    const skyMat = new MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false });
    const skyGeo = new PlaneGeometry(FAR * 2.4, FAR * 1.4);
    const sky = new Mesh(skyGeo, skyMat);
    // Its haze band sits on the horizon line as the eye sees it, the plane running on below it behind the field.
    sky.position.set(CLAY_W / 2, -H * CLAY3D_HORIZON + FAR * 0.5, -FAR * 0.95);
    scene.background = new Color(SKY_HAZE);
    sky.renderOrder = -2;
    scene.add(sky);
    this.owned.push(skyTex, skyMat, skyGeo);

    // The sun, upper right, as the 2D sky has it: a flat glow facing the eye (an off-axis sphere would stretch).
    const sunTex = canvasTexture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,252,236,1)");
      g.addColorStop(0.12, "rgba(255,244,214,0.95)");
      g.addColorStop(0.2, "rgba(255,228,170,0.35)");
      g.addColorStop(1, "rgba(255,220,160,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    const sunMat = new MeshBasicMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false });
    const sunGeo = new PlaneGeometry(2, 2);
    const sun = new Mesh(sunGeo, sunMat);
    const sunD = FAR * 0.9;
    const k = (sunD + CLAY3D_EYE_DIST) / CLAY3D_EYE_DIST;
    sun.scale.setScalar(80 * k);
    sun.position.set(CLAY_W / 2 + (302 - CLAY_W / 2) * k, -H * CLAY3D_HORIZON + (H * CLAY3D_HORIZON - 58) * k, -sunD);
    sun.renderOrder = -1;
    scene.add(sun);
    this.owned.push(sunTex, sunMat, sunGeo);

    // The field: mown stripes running away from the station.
    const grassTex = canvasTexture(64, 64, (c) => {
      c.fillStyle = GRASS_A;
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = GRASS_B;
      c.fillRect(0, 0, 32, 64);
    });
    grassTex.wrapS = grassTex.wrapT = RepeatWrapping;
    grassTex.repeat.set(24, 1);
    const grassMat = new MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
    const grassGeo = new PlaneGeometry(FAR * 2, FAR);
    grassGeo.rotateX(-Math.PI / 2);
    const grass = new Mesh(grassGeo, grassMat);
    grass.position.set(CLAY_W / 2, groundY, -FAR / 2 + CLAY3D_EYE_DIST);
    grass.receiveShadow = true;
    scene.add(grass);
    this.owned.push(grassTex, grassMat, grassGeo);

    // The tree line: two rows of cones, the far one paler with the haze.
    const coneGeo = new ConeGeometry(1, 1, 7);
    coneGeo.translate(0, 0.5, 0);
    this.owned.push(coneGeo);
    for (const row of [
      { z: -1500, n: 34, colour: TREE_FAR, h: 260, spread: 3400 },
      { z: -1100, n: 26, colour: TREE, h: 220, spread: 2600 },
    ]) {
      const mat = new MeshStandardMaterial({ color: new Color(row.colour), roughness: 1 });
      const trees = new InstancedMesh(coneGeo, mat, row.n);
      const m = new Matrix4();
      for (let i = 0; i < row.n; i++) {
        const f = (i * 0.618034) % 1;
        const x = CLAY_W / 2 - row.spread / 2 + (row.spread * i) / (row.n - 1) + (f - 0.5) * 60;
        const h = row.h * (0.75 + 0.5 * f);
        m.makeScale(h * 0.32, h, h * 0.32);
        m.setPosition(x, groundY, row.z + (f - 0.5) * 120);
        trees.setMatrixAt(i, m);
      }
      trees.castShadow = false;
      scene.add(trees);
      this.owned.push(mat, trees);
    }

    // The trap house, out on the grass ahead.
    const trap = props.get("trap");
    if (trap) {
      const g = trap.geometry.clone();
      g.rotateX(Math.PI / 2);
      this.owned.push(g);
      const mesh = new Mesh(g, trap.material);
      mesh.scale.setScalar(70);
      mesh.position.set(CLAY_W / 2, groundY, -520);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }

    // The clays: a pool of discs, each the 2D body's size on the plane z = 0.
    const clay = props.get("clay");
    const clayGeo: BufferGeometry = clay ? clay.geometry.clone() : new BoxGeometry(2, 0.3, 2);
    if (clay) clayGeo.rotateX(Math.PI / 2);
    this.owned.push(clayGeo);
    const orange = new MeshStandardMaterial({ color: new Color(CLAY_ORANGE), roughness: 0.55 });
    const gold = new MeshStandardMaterial({ color: new Color(CLAY_GOLD), roughness: 0.25, metalness: 0.7 });
    this.owned.push(orange, gold);
    for (let i = 0; i < state.status.length; i++) {
      const mesh = new Mesh(clayGeo, state.schedule.kind[i] === CLAY_KIND_GOLD ? gold : orange);
      mesh.scale.setScalar(CLAY3D_R);
      mesh.visible = false;
      mesh.castShadow = false;
      scene.add(mesh);
      this.clays.push(mesh);
    }

    // The double-barrel, along the bottom strip: the stock to the shooter's shoulder, the barrels hinged at the breech.
    const barrels = props.get("barrels");
    const stock = props.get("stock");
    const shell = props.get("shell");
    const add = (into: Group, p: { geometry: BufferGeometry; material: Material | Material[] } | undefined): Mesh | null => {
      if (!p) return null;
      const g = p.geometry.clone();
      g.rotateX(Math.PI / 2);
      this.owned.push(g);
      const mesh = new Mesh(g, p.material);
      into.add(mesh);
      return mesh;
    };
    const stockMesh = add(this.gun, stock);
    // The action in brushed gunmetal (the file's polished silver mirrors the room light as blotches this close up).
    if (stockMesh && Array.isArray(stockMesh.material)) {
      const steel = new MeshStandardMaterial({ color: new Color("#6E737C"), metalness: 0.75, roughness: 0.42 }); // design-lint-ignore: 3D game art
      this.owned.push(steel);
      stockMesh.material = [steel, ...stockMesh.material.slice(1)];
    }
    add(this.barrels, barrels);
    for (const side of [-1, 1]) {
      const s = add(this.barrels, shell);
      if (s) {
        s.position.set(side * 0.045, 0, 0.02);
        s.scale.setScalar(0.12);
        s.visible = false;
        this.shells.push(s);
      }
    }
    this.gun.add(this.barrels);
    this.gun.scale.setScalar(150);
    scene.add(this.gun);

    if (host.software) liteMaterials(scene);
  }

  /** The gun's resting place: low and a little right of centre, pointing up the field. */
  private placeGun(state: Readonly<ClayState>, nowTick: number): void {
    const H = this.worldH;
    const kickAge = nowTick - state.shotTick;
    const kick = state.shots > 0 && kickAge >= 0 && kickAge < 8 ? (8 - kickAge) / 8 : 0;
    // The breech at a fixed screen point in the gun's strip (CLAY_GUN_ZONE), 260 px in front of the eye.
    const dist = 260;
    const ex = CLAY_W / 2;
    const ey = -H * CLAY3D_HORIZON;
    const sx = CLAY_W * 0.64;
    const sy = H * 0.965;
    this.gun.position.set(ex + ((sx - ex) * dist) / CLAY3D_EYE_DIST, ey + ((-sy - ey) * dist) / CLAY3D_EYE_DIST + kick * 2, CLAY3D_EYE_DIST - dist + kick * 10);
    this.gun.rotation.set(0.16 + kick * 0.08, -0.22, 0.05);
    const b = clayBarrelOf(state);
    const reloading = !!b && b.rl >= 0;
    const left = reloading ? Math.max(0, (b!.rl - state.tick) / 36) : 0;
    // Break open (the barrels drop about the breech) for the reload's first part, shells in, then close.
    const open = reloading ? Math.min(1, Math.min(1 - left, left) * 3) : 0;
    this.barrels.rotation.x = -0.55 * open;
    for (const s of this.shells) s.visible = reloading && left < 0.6;
  }

  draw(state: Readonly<ClayState>, size: CanvasSize, ratio: number): void {
    const worldH = clayWorldH(state);
    const key = `${worldH}:${size.width}x${size.height}`;
    if (key !== this.camKey) {
      this.cam = clayCamera(worldH, size.width, size.height);
      this.camKey = key;
    }
    // Clays where the 2D renderer draws them: one tick ahead (the tick a tap made now is judged on).
    const ahead = state.tick >= 0 ? 1 : 0;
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
    this.placeGun(state, state.tick);
    if (this.cam) this.host.setCamera(this.cam);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<ClayState>, size: CanvasSize): void {
    withClayOverlayOnly(() => drawClayWithFx(ctx, state as ClayState, size));
  }

  dispose(): void {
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
