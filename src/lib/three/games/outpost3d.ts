/**
 * Outpost's 3D view (Dec 2026; display only, never read by the sim). Joe's signed round-4 look (#752): lit crystal towers,
 * the core and the portals as real geometry with their own glow, and glass orbs, over the violet rock, through the very
 * camera the 2D renderer uses (outpost.renderer.ts `opFieldCamera`), so a crystal stands on the same pixels either way and
 * the overlay's rings, bars and tap circles sit on it.
 *
 * The models are the shared plain geometry in outpostModel.ts (the round-4 Blender script's shapes and scales), built
 * here as meshes; they are generated in code rather than loaded from a .glb, so the bounds check measures the one shape
 * both renderers draw. The rock, its veins, the roads and the socket plates are the 2D renderer's ground painting, used as
 * the backdrop (it is drawn through the same camera, so the meshes stand on it). Scene frame: three.js y up; a ground
 * point (x, y, z up) is (x, z, −y).
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type Material,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { arcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import { drawingLive } from "@/lib/arcade/finishPlaque.renderer";
import { OP_FLYER, OP_ORB_KEYS, OP_U, opDealOf, opFrozen, opMap, opMapKeyAt, opOrbXY, type OpState } from "@/lib/arcade/outpost";
import { OP_FLY_Z, OP_ORB_LIFT, OP_ORB_R, type OpCam, type Vec3 } from "@/lib/arcade/outpostScene";
import { coreModel, newModel, portalModel, towerModel, type OpModel } from "@/lib/arcade/outpostModel";
import { OP_ORB_COL, OUTPOST_FX, drawOpFlashes, drawOpGround, drawOpOverlay, opFieldCamera, opKindOf, opLiveView, type OpView } from "@/lib/arcade/outpost.renderer";
import { cameraMatrices, type CameraMatrices } from "../projection";
import { createHost } from "../host";
import { applyLighting } from "../lighting";
import type { ThreeView, ThreeViewModule } from "../view";

const mu = (v: number) => v / OP_U;
const S = (p: Vec3): [number, number, number] => [p[0], p[2], -p[1]];

/** The shared camera as the engine's matrices (vertical field of view from the lens and sensor). */
export function opSceneCamera(cam: OpCam, W: number, H: number): CameraMatrices {
  const fovY = (2 * Math.atan(cam.sensor / 2 / cam.lens) * 180) / Math.PI;
  return cameraMatrices({ eye: S(cam.loc), target: S(cam.target), up: [0, 1, 0], fovY, near: 0.2, far: 80 }, W, H);
}

/** A model's faces as one geometry per material (flat-shaded triangles), its balls and rings as meshes. */
function buildModel(M: OpModel, mats: (key: string, col: string, mat: string, glow: number) => Material, owned: { dispose(): void }[]): Group {
  const g = new Group();
  const groups = new Map<string, { col: string; mat: string; glow: number; pos: number[] }>();
  for (const f of M.faces) {
    const key = `${f.mat}|${f.col}|${f.glow.toFixed(2)}`;
    let e = groups.get(key);
    if (!e) {
      e = { col: f.col, mat: f.mat, glow: f.glow, pos: [] };
      groups.set(key, e);
    }
    const p = f.pts.map(S);
    for (let i = 1; i < p.length - 1; i++) e.pos.push(...p[0]!, ...p[i]!, ...p[i + 1]!);
  }
  for (const [key, e] of groups) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(e.pos), 3));
    geo.computeVertexNormals();
    owned.push(geo);
    g.add(new Mesh(geo, mats(key, e.col, e.mat, e.glow)));
  }
  for (const b of M.balls) {
    const geo = new SphereGeometry(b.r, 20, 12);
    owned.push(geo);
    const mesh = new Mesh(geo, mats(`ball|${b.mat}|${b.col}|${b.glow}`, b.col, b.mat, b.glow));
    mesh.position.set(...S(b.c));
    mesh.scale.set(1, b.sz, 1);
    g.add(mesh);
  }
  for (const r of M.rings) {
    const geo = new TorusGeometry(r.R, r.tube, 8, 40);
    owned.push(geo);
    const mesh = new Mesh(geo, mats(`ring|${r.col}|${r.glow}`, r.col, "ring", r.glow));
    mesh.position.set(...S(r.c));
    // A flat ring lies on the ground (the torus's own plane is xy: turned to xz); a standing one faces its yaw.
    if (r.flat) mesh.rotation.x = Math.PI / 2;
    else mesh.rotation.y = -r.yaw;
    g.add(mesh);
  }
  return g;
}

interface OrbMesh {
  shell: Mesh;
  core: Mesh;
  ice: Mesh;
  shield: Mesh;
}

class OutpostView implements ThreeView<OpState> {
  private readonly owned: { dispose(): void }[] = [];
  private readonly matCache = new Map<string, Material>();
  private readonly disposeLights: () => void;
  private statics: Group | null = null;
  private towers: Group | null = null;
  private staticKey = "";
  private towerKey = "";
  private backdrop: CanvasTexture | null = null;
  private backdropCanvas: HTMLCanvasElement | null = null;
  private backdropKey = "";
  private readonly orbs: OrbMesh[] = [];
  private readonly coreLight: PointLight;

  constructor(private readonly host: NonNullable<ReturnType<typeof createHost>>) {
    this.disposeLights = host.renderer ? applyLighting(host.renderer, host.scene, "night", 40) : () => undefined;
    this.coreLight = new PointLight(new Color("#B9A6FF"), 6, 7); // design-lint-ignore: 3D game art
    host.scene.add(this.coreLight);
  }

  private mat(key: string, col: string, kind: string, glow: number): Material {
    const hit = this.matCache.get(key);
    if (hit) return hit;
    let m: Material;
    const c = new Color(col);
    if (kind === "crystal") {
      m = new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 + 0.55 * glow, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.93, flatShading: true });
    } else if (kind === "trim") {
      m = new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.8 });
    } else if (kind === "dome") {
      m = new MeshStandardMaterial({ color: c, roughness: 0.18, metalness: 0.5 });
    } else if (kind === "ring") {
      m = new MeshBasicMaterial({ color: c, toneMapped: false });
    } else {
      m = new MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.3, flatShading: true });
    }
    this.matCache.set(key, m);
    this.owned.push(m);
    return m;
  }

  private orbMesh(i: number): OrbMesh {
    let o = this.orbs[i];
    if (o) return o;
    const sphere = new SphereGeometry(1, 24, 16);
    const ice = new SphereGeometry(1, 6, 4);
    this.owned.push(sphere, ice);
    const shellMat = new MeshStandardMaterial({ color: new Color("#FFFFFF"), transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1 }); // design-lint-ignore: 3D game art
    const coreMat = new MeshStandardMaterial({ color: new Color("#FFFFFF"), emissive: new Color("#FFFFFF"), emissiveIntensity: 0.8, roughness: 0.4 }); // design-lint-ignore: 3D game art
    const iceMat = new MeshStandardMaterial({ color: new Color("#BFF6FF"), transparent: true, opacity: 0.45, roughness: 0.05, flatShading: true }); // design-lint-ignore: 3D game art
    const shieldMat = new MeshStandardMaterial({ color: new Color(OP_ORB_COL[4]), transparent: true, opacity: 0.18, roughness: 0.1 });
    this.owned.push(shellMat, coreMat, iceMat, shieldMat);
    o = { shell: new Mesh(sphere, shellMat), core: new Mesh(sphere, coreMat), ice: new Mesh(ice, iceMat), shield: new Mesh(sphere, shieldMat) };
    this.host.scene.add(o.shell, o.core, o.ice, o.shield);
    this.orbs[i] = o;
    return o;
  }

  private paintBackdrop(s: OpState, size: CanvasSize, ratio: number): void {
    const level = opMapKeyAt(s);
    const fin = s.ended === 1 ? 1 : s.ended ? 2 : 0;
    const key = `${level}|${size.width}|${size.height}|${opKindOf(s)}|${fin}|${ratio}`;
    if (key === this.backdropKey) return;
    this.backdropKey = key;
    if (typeof document === "undefined") return;
    const cw = Math.max(1, Math.round(size.width * ratio));
    const ch = Math.max(1, Math.round(size.height * ratio));
    // three.js keeps a texture's first size, so a field that changes size (the footer going at the finish) gets a new
    // canvas and texture; the same size is repainted in place.
    if (this.backdrop && this.backdropCanvas && (this.backdropCanvas.width !== cw || this.backdropCanvas.height !== ch)) {
      this.host.scene.background = null;
      this.backdrop.dispose();
      const at = this.owned.indexOf(this.backdrop);
      if (at >= 0) this.owned.splice(at, 1);
      this.backdrop = null;
      this.backdropCanvas = null;
    }
    const c = this.backdropCanvas ?? document.createElement("canvas");
    this.backdropCanvas = c;
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawOpGround(ctx, level, size.width, size.height, opKindOf(s), fin);
    if (!this.backdrop) {
      this.backdrop = new CanvasTexture(c);
      this.backdrop.colorSpace = SRGBColorSpace;
      this.owned.push(this.backdrop);
      this.host.scene.background = this.backdrop;
    } else this.backdrop.needsUpdate = true;
  }

  /** Builds the scene's pieces for a state, as the overlay sees it (both read the same state). */
  sync(s: OpState): void {
    const level = opMapKeyAt(s);
    const mp = opMap(level);
    const fin = s.ended === 1 ? "win" : s.ended ? "loss" : "";
    const sk = `${level}|${fin}`;
    const mats = (key: string, col: string, kind: string, glow: number) => this.mat(key, col, kind, glow);
    if (sk !== this.staticKey) {
      this.staticKey = sk;
      if (this.statics) this.host.scene.remove(this.statics);
      const M = newModel();
      const cam = opFieldCamera(level, 359, 471, "play");
      mp.gates.forEach((g) => portalModel(M, mu(g[0]), mu(g[1]), Math.atan2(cam.loc[0] - mu(g[0]), -(cam.loc[1] - mu(g[1])))));
      coreModel(M, mu(mp.core[0]), mu(mp.core[1]), fin);
      this.statics = buildModel(M, mats, this.owned);
      this.host.scene.add(this.statics);
      this.coreLight.position.set(mu(mp.core[0]), 3.2, -mu(mp.core[1]) + 0.9);
      this.coreLight.color.set(fin === "win" ? "#FFD23F" : fin === "loss" ? "#FF3B5C" : "#B9A6FF"); // design-lint-ignore: 3D game art
    }
    const ready = s.tw.map((t, i) => (t >= 0 && s.cd[i] === 0 && !s.ended ? 1 : 0));
    const tk = `${level}|${s.tw.join(",")}|${s.br.join(",")}|${ready.join("")}`;
    if (tk !== this.towerKey) {
      this.towerKey = tk;
      if (this.towers) this.host.scene.remove(this.towers);
      const M = newModel();
      s.tw.forEach((t, i) => {
        if (t < 0) return;
        const q = mp.pads[i]!;
        towerModel(M, mu(q[0]), mu(q[1]), t, s.br[i]!, ready[i] === 1);
      });
      this.towers = buildModel(M, mats, this.owned);
      this.host.scene.add(this.towers);
    }
    const deal = opDealOf(s);
    deal.orbs.forEach((orb, i) => {
      const live = s.st[i] === 1;
      if (!live && !this.orbs[i]) return;
      const o = this.orbMesh(i);
      o.shell.visible = o.core.visible = live;
      o.ice.visible = live && opFrozen(s, i);
      o.shield.visible = live && s.sh[i]! > 0;
      if (!live) return;
      const [ux, uy] = opOrbXY(deal, s, i);
      const R = OP_ORB_R[OP_ORB_KEYS[orb.ty]!];
      const z = orb.ty === OP_FLYER ? OP_FLY_Z : R + OP_ORB_LIFT;
      const p = S([mu(ux), mu(uy), z]);
      const col = OP_ORB_COL[orb.ty]!;
      (o.shell.material as MeshStandardMaterial).color.set(col);
      (o.core.material as MeshStandardMaterial).color.set(col);
      (o.core.material as MeshStandardMaterial).emissive.set(col);
      o.shell.position.set(...p);
      o.shell.scale.setScalar(R);
      o.core.position.set(...p);
      o.core.scale.setScalar(R * 0.55);
      o.ice.position.set(...p);
      o.ice.scale.setScalar(R * 1.6);
      o.shield.position.set(...p);
      o.shield.scale.setScalar(R * 1.45);
    });
  }

  draw(state: Readonly<OpState>, size: CanvasSize, ratio: number): void {
    const s = state as OpState;
    this.paintBackdrop(s, size, Math.min(2, ratio));
    this.sync(s);
    const cam = opFieldCamera(opMapKeyAt(s), size.width, size.height, opKindOf(s));
    this.host.setCamera(opSceneCamera(cam, size.width, size.height));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<OpState>, size: CanvasSize): void {
    const s = state as OpState;
    const view: OpView | null = opLiveView();
    if (view) view.size = { width: size.width, height: size.height };
    // The live stage's frame (the 3D view is never a reveal's): the overlay and the finish plaque over the meshes.
    drawingLive(() => arcadeFx(ctx, OUTPOST_FX, s, () => {
      drawOpFlashes(ctx, s, size, view);
      drawOpOverlay(ctx, s, size, view);
    }, size));
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.host.scene.remove(this.coreLight);
    this.coreLight.dispose();
    this.disposeLights();
    this.host.dispose();
  }
}

/** The view on a host (three-outpost-check draws it on a host with no renderer). */
export function outpostViewOn(host: NonNullable<ReturnType<typeof createHost>>): OutpostView {
  return new OutpostView(host);
}

export const threeView: ThreeViewModule<OpState> = {
  supports: () => true,
  preload: () => Promise.resolve(),
  async create(canvas, _state, onLost) {
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new OutpostView(host);
  },
};
