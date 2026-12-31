/**
 * Blueprint's build in 3D (Pattern, Dec 2026, Joe's signed round-3 mockup; display only). A puzzle has no sim: this view
 * draws only the picture the stage already decided (BpBuildSpec, the same one the 2D painter draws) on a clear canvas
 * over the drafting sheet and under the DOM overlay, whose labels, column outline, readout and cards take every touch.
 * Built from three.js primitives in code on the 3D engine's host and lighting (src/lib/three/), as Codebreaker's board.
 *
 * The camera is the mockup's true isometric orthographic one (blueprintBoardTypes.ts bpCamera): one scene unit a cube,
 * the grid's (x, y, z) at scene (x, z, y), so every cube lands on the px the overlay and the tap mapping use. The mockup's
 * look: bevelled ice-white ceramic cubes with a thin clear coat under a big soft key light from the upper left, a faint
 * cool fill and a warm rim; a navy lacquer plate with an engraved grid and a brass trim on a walnut block. The win turns
 * the cubes to polished gold under a warm bloom, the loss to graphite under a red light from behind, and the reveal's
 * spare cube is amber glass.
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PointLight,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { BP_ART, BP_MARGIN, BP_PLATE, BP_PLINTH, bpCamera, type BlueprintBoardModule, type BlueprintBoardView, type BpBuildSpec, type BpCubeLook } from "../blueprintBoardTypes";
import { SOFTWARE_RATIO, createHost, type ThreeHost } from "../host";
import { applyLighting } from "../lighting";
import { blueprintDiffuse } from "./blueprintLight";

/** The key light's direction (scene, toward the light): high, from the upper left of the screen (lights the +y face). */
const KEY_DIR: [number, number, number] = [-0.35, 1, 0.55];

/** The navy plate's top with its engraved grid, painted once a base size. */
function plateTexture(n: number): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const px = 64 * n;
  const c = document.createElement("canvas");
  c.width = c.height = px;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = BP_ART.navy;
  ctx.fillRect(0, 0, px, px);
  ctx.strokeStyle = BP_ART.engrave;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2;
  for (let i = 0; i <= n; i++) {
    const v = Math.min(px - 1, Math.max(1, i * 64));
    ctx.beginPath();
    ctx.moveTo(v, 0);
    ctx.lineTo(v, px);
    ctx.moveTo(0, v);
    ctx.lineTo(px, v);
    ctx.stroke();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

class BlueprintBoard implements BlueprintBoardView {
  private readonly fixed = new Group();
  private readonly live = new Group();
  private shape = "";
  private layout = "";
  private undoLights: (() => void) | null = null;
  private readonly geos = new Map<string, BufferGeometry>();
  private readonly mats = new Map<string, Material>();
  private warm: PointLight | null = null;
  private red: PointLight | null = null;

  constructor(private readonly host: ThreeHost) {
    host.renderer.setClearColor(new Color(BP_ART.navyEdge), 0);
    host.scene.add(this.fixed, this.live);
  }

  private geo(key: string, make: () => BufferGeometry): BufferGeometry {
    let g = this.geos.get(key);
    if (!g) this.geos.set(key, (g = make()));
    return g;
  }

  private mat<M extends Material>(key: string, make: () => M): M {
    let m = this.mats.get(key) as M | undefined;
    if (!m) {
      m = make();
      const x = m as unknown as MeshStandardMaterial;
      if (this.host.software && x.isMeshStandardMaterial) {
        // The light tier: Lambert in the same colour (made once a material, never converted a frame).
        const lam = new MeshLambertMaterial({ color: x.color.clone(), map: x.map, transparent: x.transparent, opacity: x.opacity, emissive: x.emissive, emissiveIntensity: x.emissiveIntensity });
        x.dispose();
        m = lam as unknown as M;
      }
      this.mats.set(key, m);
    }
    return m;
  }

  private cast<T extends Object3D>(o: T): T {
    o.castShadow = !this.host.software;
    o.receiveShadow = !this.host.software;
    return o;
  }

  private cubeMat(look: BpCubeLook): Material {
    switch (look) {
      case "gold":
        return this.mat("gold", () => new MeshStandardMaterial({ color: new Color(BP_ART.gold), metalness: 1, roughness: 0.22 }));
      case "graphite":
        return this.mat("graphite", () => new MeshStandardMaterial({ color: new Color(BP_ART.graphite), metalness: 0.2, roughness: 0.6 }));
      case "amber":
        return this.mat("amber", () => new MeshPhysicalMaterial({ color: new Color(BP_ART.amber), metalness: 0, roughness: 0.1, transparent: true, opacity: 0.62, clearcoat: 1, emissive: new Color(BP_ART.amber), emissiveIntensity: 0.25 }));
      default:
        return this.mat("ice", () => new MeshPhysicalMaterial({ color: new Color(BP_ART.ice), metalness: 0, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
    }
  }

  /** The walnut block, plate, trim and lights depend only on grid size and maximum height. */
  private build(sp: BpBuildSpec): void {
    this.clearGroup(this.fixed);
    const n = sp.n, M = BP_MARGIN;
    const walnut = this.mat("walnut", () => new MeshStandardMaterial({ color: new Color(BP_ART.walnut), metalness: 0, roughness: 0.62 }));
    const brass = this.mat("brass", () => new MeshStandardMaterial({ color: new Color(BP_ART.brass), metalness: 0.85, roughness: 0.35 }));
    const navySide = this.mat("navySide", () => new MeshStandardMaterial({ color: new Color(BP_ART.navyEdge), metalness: 0.1, roughness: 0.35 }));
    const navyTop = this.mat(`navyTop${n}`, () => new MeshStandardMaterial({ color: new Color("#ffffff"), map: plateTexture(n), metalness: 0.1, roughness: 0.3 })); // design-lint-ignore: 3D game art (the texture carries the colour)
    const block = new Mesh(new RoundedBoxGeometry(n + 2 * M, BP_PLINTH, n + 2 * M, 2, 0.06), walnut);
    block.position.set(n / 2, -BP_PLATE - BP_PLINTH / 2, n / 2);
    this.fixed.add(this.cast(block));
    const side = n + 0.2;
    // Six faces of the plate: the textured top, navy sides (BoxGeometry's material order: +x, −x, +y, −y, +z, −z).
    const plate = new Mesh(new BoxGeometry(side, BP_PLATE, side), [navySide, navySide, navyTop, navySide, navySide, navySide]);
    plate.position.set(n / 2, -BP_PLATE / 2, n / 2);
    this.fixed.add(this.cast(plate));
    const t = 0.05;
    for (const [w, d, x, z] of [[side + t, t, n / 2, -0.1], [side + t, t, n / 2, n + 0.1], [t, side + t, -0.1, n / 2], [t, side + t, n + 0.1, n / 2]] as const) {
      const trim = new Mesh(new BoxGeometry(w, 0.05, d), brass);
      trim.position.set(x, 0.005, z);
      this.fixed.add(trim);
    }
    this.undoLights?.();
    this.undoLights = applyLighting(
      this.host.renderer,
      this.host.scene,
      "studio",
      60,
      this.host.software ? undefined : { centre: [n / 2, 0, n / 2], half: n + sp.hm, mapSize: 1024, radius: 4 },
      this.host.software ? blueprintDiffuse() : undefined,
    );
    // Aim the preset's key from the upper left of the screen, with biases sized for one-unit cubes.
    this.host.scene.traverse((o) => {
      const d = o as DirectionalLight;
      if (!d.isDirectionalLight) return;
      d.position.set(n / 2 + KEY_DIR[0] * 60, KEY_DIR[1] * 60, n / 2 + KEY_DIR[2] * 60);
      d.intensity = 2;
      d.shadow.bias = -0.0005;
      d.shadow.normalBias = 0.02;
      d.target.updateMatrixWorld();
    });
    this.warm = new PointLight(new Color(BP_ART.warm), 0, (n + sp.hm) * 3, 1.2);
    this.warm.position.set(n / 2, sp.hm + 2.5, n / 2);
    this.red = new PointLight(new Color(BP_ART.red), 0, (n + sp.hm) * 3, 1.2);
    this.red.position.set(-1.5, sp.hm + 1, -1.5);
    this.fixed.add(this.warm, this.red);
  }

  /** The cubes and the finish's lights. */
  private dress(sp: BpBuildSpec): void {
    const box = this.geo("cube", () => new RoundedBoxGeometry(0.96, 0.96, 0.96, 3, 0.07));
    for (const c of sp.cubes) {
      const m = new Mesh(box, this.cubeMat(c.look));
      m.position.set(c.x + 0.5, c.z + c.lift + 0.48, c.y + 0.5);
      this.live.add(c.look === "amber" ? m : this.cast(m));
    }
    if (this.warm) this.warm.intensity = sp.light === "win" ? 6 * sp.glow : 0;
    if (this.red) this.red.intensity = sp.light === "loss" ? 8 : 0;
  }

  private clearGroup(g: Group): void {
    const own = new Set<BufferGeometry>([...this.geos.values()]);
    g.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && !own.has(m.geometry)) m.geometry.dispose();
    });
    g.clear();
  }

  draw(sp: BpBuildSpec, ratio: number): void {
    const shape = `${sp.n}|${sp.hm}`;
    const layout = `${shape}|${sp.w}|${sp.h}|${sp.e.toFixed(3)}|${sp.ox}|${sp.oy}`;
    if (shape !== this.shape) {
      this.build(sp);
      this.shape = shape;
    }
    if (layout !== this.layout) {
      this.host.setCamera(bpCamera(sp));
      this.layout = layout;
    }
    this.live.clear();
    this.dress(sp);
    // Redrawn only when something changes, so even the software tier draws at the full pixel ratio (the cubes' edges).
    this.host.render(sp.w, sp.h, this.host.software ? ratio / SOFTWARE_RATIO : ratio);
  }

  dispose(): void {
    this.clearGroup(this.fixed);
    this.live.clear();
    for (const g of this.geos.values()) g.dispose();
    for (const m of this.mats.values()) {
      (m as MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
    this.undoLights?.();
    this.host.dispose();
  }
}

export const blueprintBoard: BlueprintBoardModule = {
  create(canvas, onLost) {
    const host = createHost(canvas, onLost, { alpha: true });
    if (!host) return null;
    return new BlueprintBoard(host);
  },
};
