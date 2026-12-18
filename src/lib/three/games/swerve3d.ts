/**
 * Swerve's 3D rock field (swerveRev 2, the comeback; display only): the signed gallery's deep-space run
 * (docs/mockups/retired-return-dec-2026/swerve/ on draft PR 754, round 2) built from three.js's own shapes and painted
 * textures, so nothing is fetched but three.js. Faceted teal rocks with glowing veins, iron rocks of polished metal, the
 * gold chevron; the nebula, the stars and the ringed planet are the 2D renderer's own backdrop, and what flies between
 * (bolts, shard clouds, the Lance, sparks, Expert's storm) is its `drawSwerveNear`.
 *
 * Every rock stands at its sim centre with its sim radius across and up (its depth shortened with the track, as
 * swerveLayout.ts draws the track), the ship inside its touch circle, and the camera is the same matrices the 2D fallback
 * and the pointer use (svWorldCamera), so what is drawn is what collides. It reads the state and never writes to it; the
 * overlay (pills, tags, the coach, finishes, the controls bar) is the 2D renderer's own `drawSwerveOverlay`.
 */
import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SRGBColorSpace,
} from "three";

import type { CanvasSize } from "@/lib/arcade/engine";
import { SV_IRON, SV_MARK, SWERVE_REV_COMEBACK, type SvState } from "@/lib/arcade/swerve2";
import { drawSwerveBackdrop, drawSwerveNear, drawSwerveOverlay, svBarHeight, svLightOf, svLive, svNewView, svSeen, svWorldCamera } from "@/lib/arcade/swerve2.renderer";
import { svScene, SV_Z_SCALE } from "@/lib/arcade/swerveLayout";

/** The rock mesh's corner radius (×r): halfway between detail 5's face distance (0.9922) and its corners, rescaled. */
export const SV_ROCK_MESH_R = 2 / (1 + 0.9922);
import type { SwerveState } from "@/lib/arcade/swerve";
import { createHost, type ThreeHost } from "../host";
import { applyLighting } from "../lighting";
import { mul, type CameraMatrices } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";

function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  draw(ctx);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Glowing teal veins on black (the teal rocks' emissive map). */
function veinTexture(): CanvasTexture | null {
  return paint(256, 128, (ctx) => {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#38f0d0";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let v = 0; v < 14; v++) {
      let x = rnd() * 256;
      let y = 16 + rnd() * 96;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (rnd() - 0.5) * 40;
        y += (rnd() - 0.5) * 30;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** The camera for the full canvas: the world camera (canvas less the controls bar) drawn in the canvas's top part. */
function fullCanvasCamera(size: CanvasSize, s: SvState): CameraMatrices {
  const cam = svWorldCamera(size, s);
  const bar = svBarHeight(size.height);
  const S = new Float64Array(16);
  S[0] = 1;
  S[5] = (size.height - bar) / size.height;
  S[13] = bar / size.height;
  S[10] = 1;
  S[15] = 1;
  const proj = mul(S, cam.proj);
  return { ...cam, proj, viewProj: mul(proj, cam.view), height: size.height };
}

class Swerve3dView implements ThreeView<SwerveState> {
  private rocks: Mesh[] = [];
  // The rock (CLAUDE.md rule 3): an icosphere of detail 5 (720 faces; its faces sit at least 0.9922 of the way out), its
  // corners pushed out to SV_ROCK_MESH_R so the outline swings within ±0.4 % of the sim's radius (about 1 px for the
  // biggest rock at the ship).
  private rockGeo = new IcosahedronGeometry(SV_ROCK_MESH_R, 5);
  private teal: MeshStandardMaterial;
  private iron = new MeshStandardMaterial({ color: "#5d6272", metalness: 0.9, roughness: 0.28, flatShading: true });
  private ship = new Group();
  private gold = new MeshStandardMaterial({ color: "#f6c445", emissive: new Color("#6a4406"), emissiveIntensity: 0.5, metalness: 0.75, roughness: 0.28, flatShading: true });
  private back: CanvasTexture | null = null;
  private backKey = "";
  private disposeLights: () => void;

  constructor(private host: ThreeHost) {
    const scene = host.scene;
    scene.background = new Color("#140b34");
    this.disposeLights = applyLighting(host.renderer, scene, "night", 600);
    const veins = veinTexture();
    this.teal = new MeshStandardMaterial({ color: "#211d2c", roughness: 0.85, metalness: 0.1, flatShading: true, emissive: new Color("#38f0d0"), emissiveIntensity: veins ? 1.3 : 0, emissiveMap: veins });
    // The gold chevron: a flat swept wing (its tips with the bevel 10.0 u from its centre, the sim's SV_SHIP_R), a little
    // thickness, the spine.
    const wing = new Shape();
    wing.moveTo(0, 3.2);
    wing.lineTo(9.55, -1.6);
    wing.lineTo(8.2, -3.4);
    wing.lineTo(2.2, -2.2);
    wing.lineTo(0, -3.6);
    wing.lineTo(-2.2, -2.2);
    wing.lineTo(-8.2, -3.4);
    wing.lineTo(-9.55, -1.6);
    wing.closePath();
    const body = new Mesh(new ExtrudeGeometry(wing, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.3, bevelSegments: 1 }), this.gold);
    // The shape lies in x/y as seen from behind (y up); the ship's nose points into the screen (−z).
    body.rotation.x = -Math.PI / 2 + 0.35;
    body.position.z = 0;
    this.ship.add(body);
    const ridge = new Shape();
    ridge.moveTo(0, 5);
    ridge.lineTo(1.4, -2.6);
    ridge.lineTo(-1.4, -2.6);
    ridge.closePath();
    const spine = new Mesh(new ExtrudeGeometry(ridge, { depth: 2.4, bevelEnabled: false }), this.gold);
    spine.rotation.x = -Math.PI / 2 + 0.35;
    spine.position.y = 0.6;
    this.ship.add(spine);
    scene.add(this.ship);
  }

  private rockMesh(i: number): Mesh {
    let m = this.rocks[i];
    if (!m) {
      m = new Mesh(this.rockGeo, this.teal);
      this.host.scene.add(m);
      this.rocks[i] = m;
    }
    return m;
  }

  draw(state: Readonly<SwerveState>, size: CanvasSize, ratio: number): void {
    const s = state as unknown as SvState;
    if (!s.setup) return;
    const view = svLive.view ?? svNewView();
    view.size = { width: size.width, height: size.height };
    const light = svLightOf(s);
    const key = `${size.width}x${size.height}:${light}`;
    if (key !== this.backKey) {
      this.back?.dispose();
      this.back = paint(Math.round(size.width), Math.round(size.height), (ctx) => drawSwerveBackdrop(ctx, size, light, null));
      if (this.back) this.host.scene.background = this.back;
      this.backKey = key;
    }
    const seen = svSeen(s);
    seen.forEach((q, i) => {
      const m = this.rockMesh(i);
      m.visible = true;
      m.material = q.rock.kind === SV_IRON ? this.iron : this.teal;
      const p = svScene(q.x, q.y, q.ahead);
      m.position.set(p[0], p[1], p[2]);
      const r = q.rock.r;
      // Across and up at the sim's radius, the depth shortened with the track.
      m.scale.set(r, r, r * SV_Z_SCALE);
      m.rotation.set(q.rock.id * 0.7, q.rock.id * 1.3, 0);
    });
    for (let i = seen.length; i < this.rocks.length; i++) this.rocks[i]!.visible = false;
    // The ship: banked with the steer, tumbling once the shields are gone.
    const sx = s.x / 256;
    const sy = s.y / 256;
    this.ship.position.set(sx, sy, 0);
    const lost = s.ended === 2 ? Math.min(1, (s.tick - s.endedTick + 30) / 60) : 0;
    this.ship.rotation.set(lost * 0.8, 0, -Math.max(-0.35, Math.min(0.35, ((s.tx - sx) / 40) * 0.35)) - lost * 1.6);
    this.gold.emissiveIntensity = light > 1 ? 0.9 : light < 1 ? 0.2 : 0.5;
    this.host.setCamera(fullCanvasCamera(size, s));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<SwerveState>, size: CanvasSize): void {
    const s = state as unknown as SvState;
    const view = svLive.view ?? svNewView();
    drawSwerveNear(ctx, s, size, view);
    drawSwerveOverlay(ctx, s, size, view);
  }

  dispose(): void {
    this.disposeLights();
    this.back?.dispose();
    this.rockGeo.dispose();
    this.host.dispose();
  }
}

const isSwerve2 = (state: SwerveState) => (state as unknown as SvState).sv === SV_MARK && ((state as unknown as SvState).rev ?? 0) >= SWERVE_REV_COMEBACK;

export const threeView: ThreeViewModule<SwerveState> = {
  supports: (state) => isSwerve2(state),
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (!isSwerve2(state)) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new Swerve3dView(host);
  },
};
