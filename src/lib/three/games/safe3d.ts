/**
 * Safe Cracker's vault in 3D (the Logic redesign, 14 Dec 2026, Joe's round-2 design; display only). A puzzle has no
 * sim: this view draws only what the DOM board already says (the vault's frame and inside, the steel door with its
 * bolts, hinges, locking pins and spoked wheel, the gold behind it) on a canvas laid under the DOM door, whose drums,
 * lamps, arrows and labels stay on top and take every touch. Built from three.js primitives in code (no .glb: bpy was not
 * available to the session that made it), on the 3D engine's host, lighting and projection (src/lib/three/).
 *
 * Frames: the vault box's CSS px (x right, y down) are the scene's ground plane, CSS (x, y) → scene (x, 0, y), and the
 * scene's +y comes out of the screen towards the camera (projection.ts topDownPose). The door's face is the plane y = 0,
 * drawn 1:1 under the DOM door by a camera at `safeVaultPerspective(height)`; the DOM door swings with the same CSS
 * perspective round the same hinge, so the drums and the steel move as one.
 */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { createHost, type ThreeHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { cameraMatrices, topDownPose } from "../projection";
import { SAFE_DOOR_OPEN_DEG, SAFE_VAULT_FOV, type SafeVaultLayout, type SafeVaultModule, type SafeVaultPose, type SafeVaultView } from "../safeVaultTypes";

/** The vault's own colours (game art, DESIGN.md section 9; never page chrome). */
const ART = {
  steel: "#B9BBBF", // design-lint-ignore: 3D game art (the door's steel)
  plate: "#A8AAAF", // design-lint-ignore: 3D game art (the door's brushed plate)
  frame: "#16171B", // design-lint-ignore: 3D game art (the vault's frame)
  inside: "#2A1D08", // design-lint-ignore: 3D game art (the vault's inside, warm dark)
  gold: "#E2C07A", // design-lint-ignore: 3D game art (the gold bars)
  goldGlow: "#FFD27A", // design-lint-ignore: 3D game art (the gold's own light)
  bolt: "#DDE1E7", // design-lint-ignore: 3D game art (bolt heads)
  hinge: "#8D939D", // design-lint-ignore: 3D game art (hinge barrels)
  pin: "#CFD4DB", // design-lint-ignore: 3D game art (the locking pins)
  wheel: "#E9ECF0", // design-lint-ignore: 3D game art (the spoked wheel)
  knob: "#2B2F36", // design-lint-ignore: 3D game art (the wheel's knobs)
  clear: "#0B0D12", // design-lint-ignore: 3D game art (behind everything)
} as const;

/** How far the door's steel stands proud of the frame and how thick it is (px). */
const DOOR_T = 18;
/** The software tier's metals, as a share of their colour (Lambert has no metal). */
const SOFTWARE_METAL_DIM = 0.8;
const FRAME_DROP = 4;
/** Where the locking pins sit down the door's right edge (share of its height). */
const PIN_AT = [0.18, 0.4, 0.62, 0.84] as const;
const HINGE_AT = [0.22, 0.78] as const;

/** The door plate's brushed finish (concentric fine rings, the gallery's), painted once on a small canvas. */
function brushedTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#9AA1AD"; // design-lint-ignore: 3D game art (the plate's base)
  ctx.fillRect(0, 0, 256, 256);
  for (let r = 2; r < 190; r += 2.5) {
    ctx.strokeStyle = r % 5 < 2.5 ? "rgb(255 255 255 / 0.07)" : "rgb(0 0 0 / 0.06)"; // design-lint-ignore: 3D game art (brushing)
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(128, 102, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

const steel = (colour: string, rough = 0.36, metal = 0.85) => new MeshStandardMaterial({ color: new Color(colour), roughness: rough, metalness: metal });

class SafeVault implements SafeVaultView {
  private readonly content = new Group();
  private door = new Group();
  private wheel = new Group();
  private pins: Mesh[] = [];
  private gold: MeshStandardMaterial | null = null;
  private glowLight: PointLight | null = null;
  private key = "";
  private undoLights: (() => void) | null = null;

  constructor(private readonly host: ThreeHost) {
    host.renderer.setClearColor(new Color(ART.clear), 1);
    host.scene.add(this.content);
  }

  /** Builds the vault for a layout (again only when the layout changes). */
  private build(l: SafeVaultLayout): void {
    this.clear();
    const { door: d } = l;
    const shadows = !this.host.software;
    const cast = (o: Object3D) => {
      o.castShadow = shadows;
      o.receiveShadow = shadows;
      return o;
    };
    // The frame round the opening (four slabs, their front FRAME_DROP under the door's face).
    const frameMat = steel(ART.frame, 0.62, 0.55);
    const gap = 2;
    const ox = d.x - gap, oy = d.y - gap, ow = d.w + gap * 2, oh = d.h + gap * 2;
    const slab = (x: number, z: number, w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      const m = new Mesh(new BoxGeometry(w, 40, h), frameMat);
      m.position.set(x + w / 2, -FRAME_DROP - 20, z + h / 2);
      this.content.add(cast(m));
    };
    slab(0, 0, l.width, oy);
    slab(0, oy + oh, l.width, l.height - oy - oh);
    slab(0, oy, ox, oh);
    slab(ox + ow, oy, l.width - ox - ow, oh);
    // The inside: a deep box behind the opening, its back wall carrying nine gold bars.
    const depth = Math.round(d.w * 0.95 + 24);
    const insideMat = new MeshStandardMaterial({ color: new Color(ART.inside), roughness: 0.92, metalness: 0.05, side: DoubleSide });
    const back = new Mesh(new PlaneGeometry(ow, oh), insideMat);
    back.rotation.x = -Math.PI / 2;
    back.position.set(ox + ow / 2, -depth, oy + oh / 2);
    this.content.add(cast(back));
    // The four walls from the opening down to the back (planes in x–y for the top and bottom, z–y for the sides).
    const wall = (w: number, x: number, z: number, rotY: number) => {
      const m = new Mesh(new PlaneGeometry(w, depth), insideMat);
      m.rotation.set(0, rotY, 0);
      m.position.set(x, -FRAME_DROP - depth / 2, z);
      this.content.add(cast(m));
    };
    wall(ow, ox + ow / 2, oy, 0);
    wall(ow, ox + ow / 2, oy + oh, 0);
    wall(oh, ox, oy + oh / 2, Math.PI / 2);
    wall(oh, ox + ow, oy + oh / 2, Math.PI / 2);
    this.gold = new MeshStandardMaterial({ color: new Color(ART.gold), roughness: 0.24, metalness: 1, emissive: new Color(ART.goldGlow), emissiveIntensity: 0 });
    const bw = ow * 0.26, bh = oh * 0.2, bd = 18;
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++) {
        const bar = new Mesh(new RoundedBoxGeometry(bw, bd, bh, 2, 3), this.gold);
        const x = ox + ow / 2 + (col - 1) * (bw + 4);
        const z = oy + oh - 14 - bh / 2 - row * (bh + 4);
        bar.position.set(x, -depth + bd / 2, z);
        this.content.add(cast(bar));
      }
    this.glowLight = new PointLight(new Color(ART.goldGlow), 0, depth * 3, 1.4);
    this.glowLight.position.set(ox + ow / 2, -depth * 0.35, oy + oh / 2);
    this.content.add(this.glowLight);
    // Hinge barrels on the frame by the door's left edge (they stay as the door swings).
    const hingeMat = steel(ART.hinge, 0.4);
    for (const at of HINGE_AT) {
      const m = new Mesh(new CylinderGeometry(6, 6, 36, 20), hingeMat);
      m.position.set(d.x - 2, -6, d.y + d.h * at);
      m.rotation.x = Math.PI / 2;
      this.content.add(cast(m));
    }
    // The door: a group round its hinge (x = d.x), swung by `open`.
    this.door = new Group();
    this.door.position.set(d.x, 0, 0);
    const body = new Mesh(new RoundedBoxGeometry(d.w, DOOR_T, d.h, 3, 6), steel(ART.steel, 0.34));
    body.position.set(d.w / 2, -DOOR_T / 2 - 2, d.y + d.h / 2);
    const brushed = brushedTexture();
    const plateMat = new MeshStandardMaterial({ color: new Color(ART.plate), map: brushed, roughness: 0.42, metalness: 0.8 });
    const plate = new Mesh(new BoxGeometry(Math.max(1, d.w - 18), 2, Math.max(1, d.h - 18)), plateMat);
    plate.position.set(d.w / 2, -1, d.y + d.h / 2);
    this.door.add(cast(body), cast(plate));
    const boltMat = steel(ART.bolt, 0.28, 0.9);
    for (const [bx, bz] of [[15, 15], [d.w - 15, 15], [15, d.h - 15], [d.w - 15, d.h - 15]] as const) {
      const b = new Mesh(new SphereGeometry(4.5, 16, 12), boltMat);
      b.position.set(bx, 0, d.y + bz);
      b.scale.y = 0.7;
      this.door.add(cast(b));
    }
    const pinMat = steel(ART.pin, 0.3, 0.9);
    this.pins = PIN_AT.map((at) => {
      const p = new Mesh(new CylinderGeometry(5.5, 5.5, 1, 18), pinMat);
      p.rotation.z = Math.PI / 2;
      p.position.set(d.w, -4, d.y + d.h * at);
      this.door.add(cast(p));
      return p;
    });
    // The spoked wheel, standing proud of the door's face by the lamps.
    this.wheel = new Group();
    const wd = l.wheel.d;
    const wheelMat = steel(ART.wheel, 0.26, 0.9);
    const ring = new Mesh(new TorusGeometry(wd * 0.36, wd * 0.045, 10, 36), steel(ART.knob, 0.45, 0.7));
    ring.rotation.x = Math.PI / 2;
    this.wheel.add(cast(ring));
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const spoke = new Mesh(new CylinderGeometry(wd * 0.05, wd * 0.05, wd * 0.43, 10), wheelMat);
      spoke.rotation.set(0, -a, Math.PI / 2);
      spoke.position.set(Math.cos(a) * wd * 0.215, 0, Math.sin(a) * wd * 0.215);
      const knob = new Mesh(new SphereGeometry(wd * 0.085, 12, 10), steel(ART.knob, 0.4, 0.6));
      knob.position.set(Math.cos(a) * wd * 0.43, 0, Math.sin(a) * wd * 0.43);
      this.wheel.add(cast(spoke), cast(knob));
    }
    const hub = new Mesh(new CylinderGeometry(wd * 0.16, wd * 0.18, 5, 20), wheelMat);
    this.wheel.add(cast(hub));
    this.wheel.position.set(l.wheel.cx, 4, d.y + l.wheel.cy);
    this.door.add(this.wheel);
    this.content.add(this.door);
    if (this.host.software) {
      // Lambert has no metal: a metal's full colour as plain diffuse reads washed out, so the software tier draws metals
      // a little darker (the Lambert copies share each material's colour; each material is dimmed once). The mockup pass
      // (14 Dec 2026): a fifth, not a third, so the door reads as the signed-off mockup's light brushed steel.
      this.content.traverse((o) => {
        const m = (o as Mesh).material as MeshStandardMaterial | undefined;
        if (!m || !(m as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial || m.userData["dimmed"]) return;
        m.userData["dimmed"] = 1;
        if (m.metalness >= 0.5) m.color.multiplyScalar(SOFTWARE_METAL_DIM);
      });
      liteMaterials(this.content);
    }
    // Light once: the studio preset, its key light from the upper left, soft shadows on a GPU.
    this.undoLights?.();
    const half = Math.max(l.width, l.height) * 0.75;
    this.undoLights = applyLighting(this.host.renderer, this.host.scene, "studio", 1000, shadows ? { centre: [l.width / 2, 0, l.height / 2], half, mapSize: 1024, radius: 3 } : undefined);
    this.host.setCamera(cameraMatrices(topDownPose(l.width, l.height, { fovY: SAFE_VAULT_FOV }), l.width, l.height));
  }

  private clear(): void {
    const geos = new Set<BufferGeometry>();
    const mats = new Set<Material>();
    this.content.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      geos.add(m.geometry);
      for (const x of Array.isArray(m.material) ? m.material : [m.material]) mats.add(x);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) {
      (m as MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
    this.content.clear();
    this.pins = [];
  }

  draw(l: SafeVaultLayout, pose: SafeVaultPose, ratio: number): void {
    const key = `${l.width}|${l.height}|${l.door.x}|${l.door.y}|${l.door.w}|${l.door.h}|${l.wheel.cx}|${l.wheel.cy}|${l.wheel.d}`;
    if (key !== this.key) {
      this.key = key;
      this.build(l);
    }
    // The swing round the hinge (+z is the screen's down, so a turn of −φ sends the door's right edge into the vault).
    const phi = (Math.max(0, Math.min(1, pose.open)) * SAFE_DOOR_OPEN_DEG * Math.PI) / 180;
    this.door.rotation.z = -phi;
    const out = Math.max(0, Math.min(1, pose.pins));
    for (const p of this.pins) {
      const len = 10 + 9 * out;
      p.scale.set(1, len, 1);
      p.position.x = l.door.w - 10 + len / 2;
    }
    this.wheel.rotation.y = (-pose.wheelDeg * Math.PI) / 180;
    if (this.gold) this.gold.emissiveIntensity = 0.05 + pose.glow * 0.45;
    if (this.glowLight) this.glowLight.intensity = pose.glow * 2.2;
    this.host.render(l.width, l.height, ratio);
  }

  dispose(): void {
    this.clear();
    this.undoLights?.();
    this.host.dispose();
  }
}

export const safeVault: SafeVaultModule = {
  create(canvas, onLost) {
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new SafeVault(host);
  },
};
