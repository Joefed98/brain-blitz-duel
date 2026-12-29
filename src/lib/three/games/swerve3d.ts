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
  AdditiveBlending,
  CanvasTexture,
  Color,
  ConeGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  Shape,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";

import type { CanvasSize } from "@/lib/arcade/engine";
import { SV_BLAST, SV_IRON, SV_MARK, SWERVE_REV_COMEBACK, type SvState } from "@/lib/arcade/swerve2";
import { drawSwerveBackdrop, drawSwerveNear, drawSwerveOverlay, svBarHeight, svLossTicks, svLightOf, svLive, svNewView, svSeen, svWorldCamera } from "@/lib/arcade/swerve2.renderer";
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

/** A seeded 0–1 stream (display only: the textures are painted once). */
function stream(seed: number): () => number {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
}

/**
 * Glowing teal veins on black (the teal rocks' emissive map): the gallery's branching veins, each a wide faint glow, a
 * mid stroke and a bright core.
 */
function veinTexture(): CanvasTexture | null {
  const rnd = stream(29);
  const t = paint(512, 256, (ctx) => {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 512, 256);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let v = 0; v < 30; v++) {
      let x = rnd() * 512;
      let y = 12 + rnd() * 232;
      const pts: [number, number][] = [[x, y]];
      for (let k = 0; k < 12; k++) {
        x += (rnd() - 0.5) * 70;
        y += (rnd() - 0.5) * 46;
        pts.push([x, y]);
      }
      for (const [w, c] of [[9, "rgba(40,220,200,0.2)"], [4, "rgba(70,240,215,0.6)"], [1.6, "rgba(210,255,246,1)"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.stroke();
      }
    }
  });
  if (t) t.wrapS = RepeatWrapping;
  return t;
}

/** A mottled dark rock skin (the rocks' colour and bump map: pits and lumps inside the sim's outline). */
function skinTexture(seed: number, base: string): CanvasTexture | null {
  const rnd = stream(seed);
  const t = paint(512, 256, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) {
      const c = 30 + rnd() * 60;
      ctx.fillStyle = `rgba(${Math.round(c + 8)},${Math.round(c)},${Math.round(c + 12)},${0.25 + rnd() * 0.4})`;
      ctx.beginPath();
      ctx.arc(rnd() * 512, rnd() * 256, 1 + rnd() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  if (t) t.wrapS = RepeatWrapping;
  return t;
}

/** A soft round glow (the engines' cores and halos). */
function glowTexture(): CanvasTexture | null {
  return paint(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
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
  private rocks: { m: Group; turn: Mesh }[] = [];
  // The rock (CLAUDE.md rule 3): an icosphere of detail 5 (720 faces; its faces sit at least 0.9922 of the way out), its
  // corners pushed out to SV_ROCK_MESH_R so the outline swings within ±0.4 % of the sim's radius (about 1 px for the
  // biggest rock at the ship).
  private rockGeo = new IcosahedronGeometry(SV_ROCK_MESH_R, 5);
  private teal: MeshStandardMaterial;
  private iron: MeshStandardMaterial;
  // swerveRev 4's orange rock: a plain orange (its star and rim are drawSwerveNear's).
  private orange = new MeshStandardMaterial({ color: "#c2531a", emissive: new Color("#7a2c08"), emissiveIntensity: 0.8, roughness: 0.7, flatShading: true });
  private engines: { core: Sprite; halo: Sprite; flame: Mesh }[] = [];
  private wings: Mesh[] = [];
  private ship = new Group();
  private gold = new MeshStandardMaterial({ color: "#f6c445", emissive: new Color("#6a4406"), emissiveIntensity: 0.5, metalness: 0.75, roughness: 0.28, flatShading: true });
  private back: CanvasTexture | null = null;
  private backKey = "";
  private disposeLights: () => void;

  constructor(private host: ThreeHost) {
    const scene = host.scene;
    scene.background = new Color("#140b34");
    this.disposeLights = applyLighting(host.renderer, scene, "night", 600);
    // Teal rock: a mottled dark skin (also its bump, so it reads as rock, not a ball) under glowing veins; iron: dark
    // gunmetal with a little sheen, never a mirror.
    const veins = veinTexture();
    const skin = skinTexture(4, "#3a3640");
    this.teal = new MeshStandardMaterial({ color: "#c4bccf", map: skin, bumpMap: skin, bumpScale: 2.5, roughness: 0.9, metalness: 0.05, flatShading: true, emissive: new Color("#38f0d0"), emissiveIntensity: veins ? 1.8 : 0, emissiveMap: veins });
    const ironSkin = skinTexture(11, "#5c6370");
    this.iron = new MeshStandardMaterial({ color: "#a4adbd", map: ironSkin, bumpMap: ironSkin, bumpScale: 1.5, metalness: 0.45, roughness: 0.42, envMapIntensity: 0.8, emissive: new Color("#141a24"), emissiveIntensity: 1, flatShading: true });
    // The gold chevron: a flat swept wing (its tips with the bevel 10.0 u from its centre, the sim's SV_SHIP_R), a little
    // thickness, the spine.
    // Each wing its own half (the left the right one mirrored; they meet on the centre line, so together they are the
    // one chevron; on a loss they tear apart).
    const wing = new Shape();
    wing.moveTo(0, 3.2);
    wing.lineTo(9.55, -1.6);
    wing.lineTo(8.2, -3.4);
    wing.lineTo(2.2, -2.2);
    wing.lineTo(0, -3.6);
    wing.closePath();
    const half = new ExtrudeGeometry(wing, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.3, bevelSegments: 1 });
    for (const side of [-1, 1]) {
      const m = new Mesh(half, this.gold);
      m.scale.x = side;
      // The shape lies in x/y as seen from behind (y up); the ship's nose points into the screen (−z).
      m.rotation.x = -Math.PI / 2 + 0.35;
      this.ship.add(m);
      this.wings.push(m);
    }
    // The engines: a white-hot core, a cyan halo and a faint flame behind each nozzle (light only, behind the hull).
    const glow = glowTexture();
    for (const ex of [-2.6, 2.6]) {
      const core = new Sprite(new SpriteMaterial({ map: glow, color: new Color("#ffe7a8"), transparent: true, depthWrite: false, blending: AdditiveBlending }));
      core.scale.set(3, 3, 1);
      core.position.set(ex, -0.5, 2.6);
      const halo = new Sprite(new SpriteMaterial({ map: glow, color: new Color("#3fe8ff"), transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending }));
      halo.scale.set(7, 7, 1);
      halo.position.set(ex, -0.5, 3.4);
      const flame = new Mesh(
        new ConeGeometry(0.9, 6, 16, 1, true),
        new MeshBasicMaterial({ color: "#8ff6ff", transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }),
      );
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ex, -0.5, 5.2);
      this.ship.add(core, halo, flame);
      this.engines.push({ core, halo, flame });
    }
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

  /**
   * Rock i: the mesh turns inside a group, and the group carries the sim's radius across and up and the track's
   * shortened depth in world axes, so the outline stays the sim's circle whichever way the rock is turned.
   */
  private rockMesh(i: number): { m: Group; turn: Mesh } {
    let r = this.rocks[i];
    if (!r) {
      const m = new Group();
      const turn = new Mesh(this.rockGeo, this.teal);
      m.add(turn);
      this.host.scene.add(m);
      r = { m, turn };
      this.rocks[i] = r;
    }
    return r;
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
      const { m, turn } = this.rockMesh(i);
      m.visible = true;
      turn.material = q.rock.kind === SV_IRON ? this.iron : q.rock.kind === SV_BLAST ? this.orange : this.teal;
      const p = svScene(q.x, q.y, q.ahead);
      m.position.set(p[0], p[1], p[2]);
      const r = q.rock.r;
      // Across and up at the sim's radius, the depth shortened with the track (in world axes, on the group).
      m.scale.set(r, r, r * SV_Z_SCALE);
      turn.rotation.set(q.rock.id * 0.7, q.rock.id * 1.3, 0);
    });
    for (let i = seen.length; i < this.rocks.length; i++) this.rocks[i]!.m.visible = false;
    // The ship: banked with the steer, tumbling once the shields are gone.
    const sx = s.x / 256;
    const sy = s.y / 256;
    this.ship.position.set(sx, sy, 0);
    const lost = s.ended === 2 ? Math.min(1, (svLossTicks(s) + 30) / 60) : 0;
    this.ship.rotation.set(lost * 0.8, 0, -Math.max(-0.35, Math.min(0.35, ((s.tx - sx) / 40) * 0.35)) - lost * 1.6);
    // On a loss the wings tear apart (as the 2D ship does) and the engines die.
    this.wings.forEach((w, i) => {
      const side = i === 0 ? -1 : 1;
      w.position.set(side * lost * 4, -lost * 1.5, 0);
      w.rotation.z = -side * lost * 0.55;
    });
    const flicker = 0.85 + 0.15 * Math.sin(s.tick * 0.9);
    for (const e of this.engines) {
      e.core.visible = e.halo.visible = e.flame.visible = !lost;
      (e.halo.material as SpriteMaterial).opacity = 0.6 * flicker;
      e.flame.scale.y = flicker;
    }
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
