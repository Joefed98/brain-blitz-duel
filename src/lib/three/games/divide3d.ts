/**
 * The Divide's 3D view (divideRev 1; display only, never read by the sim), as the signed round-4 page's "In the app" note
 * asks (gallery #752, games/divide.md): one instanced mesh of bevelled smoked-glass tiles over the substrate's ghost
 * circuitry, one gold slab revealed by the claimed-cell mask, and real lights for the sparks, so every glass top (not
 * only the bevels, as the 2D renderer's plates) takes your spark's gold, the plasma's orange and the wire's cyan.
 *
 * Straight down through an orthographic camera whose window is exactly the canvas (CSS px), so a tile sits on the
 * collision cell the 2D renderer draws it on (divideLayout / divideCellRect; the bounds rule) and every touch maps as
 * before. Everything else (the frame, land lips and pulses, routes, beacons, wire, sparks, claim front, words, HUD,
 * finishes) is the 2D renderer's, drawn over this view (drawDivide's `overlay`).
 */
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Shape,
  SRGBColorSpace,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { divideHazardAt, divideHazardLive, DIVIDE_COLS, DIVIDE_REV, DIVIDE_REV_DEEP, DIVIDE_ROWS, type DivideState } from "@/lib/arcade/divide";
import { divideCellRect, divideLandNow, divideLayout, divideToScreen, drawDivide, paintDivideGold, paintDivideSubstrate, type DivideLayout } from "@/lib/arcade/divide.renderer";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { mul, invert, type CameraMatrices, type Mat4 } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";

const NEAR = 1;
const FAR = 2000;
const EYE = 1000;
/** The tile's and the gold slab's heights, px (the mockup's TILE: a 5 px tile, the slab 7 px). */
export const DIVIDE3D_TILE_H = 5;
export const DIVIDE3D_SLAB_H = 7;
const SEAM = 2.2;
const BEVEL = 2.4;

/** The orthographic camera whose window is the canvas: screen (x, y) px is scene (x, −y). */
export function divideCamera(width: number, height: number): CameraMatrices {
  const proj = new Float64Array(16);
  proj[0] = 2 / width;
  proj[5] = 2 / height;
  proj[10] = -2 / (FAR - NEAR);
  proj[12] = -1;
  proj[13] = 1;
  proj[14] = -(FAR + NEAR) / (FAR - NEAR);
  proj[15] = 1;
  const view = new Float64Array(16);
  view[0] = view[5] = view[10] = view[15] = 1;
  view[14] = -EYE;
  const viewProj = mul(proj as Mat4, view as Mat4);
  return { view, proj, viewProj, invViewProj: invert(viewProj), width, height, pose: { eye: [width / 2, -height / 2, EYE], target: [width / 2, -height / 2, 0], up: [0, 1, 0], fovY: 0 } };
}

const GLASS = "#1C2740"; // design-lint-ignore: 3D game art (smoked glass)
const GOLD_LIGHT = "#FFD98A"; // design-lint-ignore: 3D game art (light colours)
const PLASMA_LIGHT = "#FF7A3C"; // design-lint-ignore: 3D game art (light colours)
const WIRE_LIGHT = "#3CE1FF"; // design-lint-ignore: 3D game art (light colours)

class DivideView implements ThreeView<DivideState> {
  private readonly disposeLights: () => void;
  private tiles: InstancedMesh | null = null;
  private tileGeo: ExtrudeGeometry | null = null;
  private readonly glass: MeshStandardMaterial;
  private substrate: Mesh | null = null;
  private slab: Mesh | null = null;
  private goldTex: CanvasTexture | null = null;
  private subTex: CanvasTexture | null = null;
  private maskTex: CanvasTexture | null = null;
  private mask: HTMLCanvasElement | null = null;
  private maskKey = "";
  private sizeKey = "";
  private readonly you: PointLight;
  private readonly plasma: PointLight[] = [];
  private readonly wire: PointLight;

  constructor(private readonly host: NonNullable<ReturnType<typeof createHost>>, state: Readonly<DivideState>) {
    const scene = host.scene;
    this.disposeLights = applyLighting(host.renderer, scene, "night", 1200);
    scene.background = new Color("#04060B"); // design-lint-ignore: 3D game art (the substrate's dark)
    const key = new DirectionalLight(new Color("#E6EEFF"), 1.1); // design-lint-ignore: 3D game art (the key light, top left)
    key.position.set(-600, 600, 900);
    scene.add(key);
    this.glass = new MeshStandardMaterial({ color: new Color(GLASS), roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.8 });
    this.you = new PointLight(new Color(GOLD_LIGHT), 0, 0, 0);
    scene.add(this.you);
    for (let i = 0; i < state.plan.hazards.length; i++) {
      const l = new PointLight(new Color(PLASMA_LIGHT), 0, 0, 0);
      scene.add(l);
      this.plasma.push(l);
    }
    this.wire = new PointLight(new Color(WIRE_LIGHT), 0, 0, 0);
    scene.add(this.wire);
  }

  /** The tiles, substrate and slab for a canvas size (rebuilt only when the size changes). */
  private build(size: CanvasSize, L: DivideLayout): void {
    const key = L.key;
    if (key === this.sizeKey) return;
    this.sizeKey = key;
    const scene = this.host.scene;
    for (const m of [this.tiles, this.substrate, this.slab]) if (m) scene.remove(m);
    this.tiles?.dispose();
    this.tileGeo?.dispose();
    this.substrate?.geometry.dispose();
    (this.substrate?.material as MeshStandardMaterial | undefined)?.dispose();
    this.slab?.geometry.dispose();
    (this.slab?.material as MeshStandardMaterial | undefined)?.dispose();
    this.goldTex?.dispose();
    this.subTex?.dispose();
    this.maskTex?.dispose();
    // One bevelled tile, the cell less its seam, extruded up from z = 0.
    const w = L.cw - SEAM - 2 * BEVEL;
    const h = L.ch - SEAM - 2 * BEVEL;
    const shape = new Shape();
    shape.moveTo(-w / 2, -h / 2);
    shape.lineTo(w / 2, -h / 2);
    shape.lineTo(w / 2, h / 2);
    shape.lineTo(-w / 2, h / 2);
    shape.closePath();
    this.tileGeo = new ExtrudeGeometry(shape, { depth: DIVIDE3D_TILE_H - BEVEL, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 2, curveSegments: 1 });
    this.tiles = new InstancedMesh(this.tileGeo, this.glass, DIVIDE_COLS * DIVIDE_ROWS);
    const m = new Matrix4();
    for (let i = 0; i < DIVIDE_COLS * DIVIDE_ROWS; i++) {
      // The square tiles (divideRev 2's rail is under the gold slab alone).
      m.makeTranslation(L.tx + ((i % DIVIDE_COLS) + 0.5) * L.cw, -(L.ty + (Math.floor(i / DIVIDE_COLS) + 0.5) * L.ch), 0);
      this.tiles.setMatrixAt(i, m);
    }
    this.tiles.instanceMatrix.needsUpdate = true;
    scene.add(this.tiles);
    // The substrate (the ghost circuitry under the glass) and the gold slab, each the whole canvas.
    const sub = document.createElement("canvas");
    sub.width = Math.round(size.width * 2);
    sub.height = Math.round(size.height * 2);
    const sc = sub.getContext("2d");
    if (sc) {
      sc.scale(2, 2);
      paintDivideSubstrate(sc, L);
    }
    this.subTex = new CanvasTexture(sub);
    this.subTex.colorSpace = SRGBColorSpace;
    this.substrate = new Mesh(new PlaneGeometry(size.width, size.height), new MeshStandardMaterial({ map: this.subTex, roughness: 0.9, metalness: 0 }));
    this.substrate.position.set(size.width / 2, -size.height / 2, -4);
    scene.add(this.substrate);
    const gold = document.createElement("canvas");
    gold.width = Math.round(size.width * 2);
    gold.height = Math.round(size.height * 2);
    const gc = gold.getContext("2d");
    if (gc) {
      gc.scale(2, 2);
      paintDivideGold(gc, L);
    }
    this.goldTex = new CanvasTexture(gold);
    this.goldTex.colorSpace = SRGBColorSpace;
    this.mask = document.createElement("canvas");
    this.mask.width = Math.round(size.width);
    this.mask.height = Math.round(size.height);
    this.maskTex = new CanvasTexture(this.mask);
    this.maskKey = "";
    this.slab = new Mesh(
      new PlaneGeometry(size.width, size.height),
      new MeshStandardMaterial({ map: this.goldTex, alphaMap: this.maskTex, alphaTest: 0.5, metalness: 0.55, roughness: 0.42, emissive: new Color("#6A4814"), emissiveIntensity: 0.75 }), // design-lint-ignore: 3D game art (the gold's own warmth)
    );
    this.slab.position.set(size.width / 2, -size.height / 2, DIVIDE3D_SLAB_H);
    scene.add(this.slab);
    if (this.host.software) liteMaterials(scene);
  }

  /** The claimed-cell mask (white where the land is drawn this frame; the claim front reveals cells as it passes). */
  private updateMask(L: DivideLayout, land: (cell: number) => boolean, key: string): void {
    if (!this.mask || !this.maskTex || key === this.maskKey) return;
    this.maskKey = key;
    const c = this.mask.getContext("2d");
    if (!c) return;
    c.fillStyle = "#000";
    c.fillRect(0, 0, this.mask.width, this.mask.height);
    c.fillStyle = "#fff";
    for (let i = 0; i < L.g.cols * L.g.rows; i++) {
      if (!land(i)) continue;
      const r = divideCellRect(L, i);
      c.fillRect(r.x, r.y, r.w, r.h);
    }
    this.maskTex.needsUpdate = true;
  }

  draw(state: Readonly<DivideState>, size: CanvasSize, ratio: number): void {
    const L = divideLayout(size, state.rev);
    this.build(size, L);
    const now = divideLandNow(state as DivideState, L);
    this.updateMask(L, now.land, now.key);
    const reach = Math.max(L.cw, L.ch);
    const [sx, sy] = divideToScreen(L, state.px, state.py);
    this.you.position.set(sx, -sy, 26);
    this.you.intensity = 2.2;
    this.you.distance = reach * 5;
    state.plan.hazards.forEach((h, i) => {
      const l = this.plasma[i];
      if (!l) return;
      if (!divideHazardLive(h, state.tick)) {
        l.intensity = 0;
        return;
      }
      const p = divideHazardAt(h, state.tick);
      const [hx, hy] = divideToScreen(L, p.x, p.y);
      l.position.set(hx, -hy, 22);
      l.intensity = 2;
      l.distance = reach * 4;
    });
    if (state.trail.length) {
      const mid = state.trail[Math.floor(state.trail.length / 2)]!;
      const r = divideCellRect(L, mid);
      this.wire.position.set(r.x + r.w / 2, -(r.y + r.h / 2), 20);
      this.wire.intensity = 1.4;
      this.wire.distance = reach * Math.min(8, 2 + state.trail.length / 2);
    } else this.wire.intensity = 0;
    this.host.setCamera(divideCamera(size.width, size.height));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<DivideState>, size: CanvasSize): void {
    drawDivide(ctx, state as DivideState, size, { overlay: true });
  }

  dispose(): void {
    this.tileGeo?.dispose();
    this.goldTex?.dispose();
    this.subTex?.dispose();
    this.maskTex?.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

/** Both stamps are drawn, each on its own field (divideLayout). */
const drawable = (state: DivideState) => state.rev === DIVIDE_REV || state.rev === DIVIDE_REV_DEEP;

export const threeView: ThreeViewModule<DivideState> = {
  supports: drawable,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (!drawable(state)) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new DivideView(host, state);
  },
};
