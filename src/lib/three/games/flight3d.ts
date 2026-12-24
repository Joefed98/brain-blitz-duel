/**
 * Flightpath's 3D range (bullRev 10, the comeback; display only): the signed gallery's golden-hour meadow range
 * (docs/mockups/retired-return-dec-2026/bullseye/ on draft PR 754, round 2) built from three.js's own shapes and painted
 * textures, so nothing is fetched but three.js. The lit timber deck with its brass strip lights, the lane bollards and
 * their lamps, the festoon of bulbs, the straw boss on its A-frame with the World Archery face and the lane card, the gold
 * hoop on its pole; the sky, the far trees, the meadow and its lane lines are the 2D renderer's own backdrop, and the near
 * layer (the flags, the windsock, the arrows in the face, the arrow in flight, the bow) is its `drawFlightNear`.
 *
 * Every piece stands where the sim's shapes are (scene units are the sim's cm along flightLayout.ts's shortened range),
 * and the camera is the same matrices the 2D fallback and the pointer use (fpWorldCamera), so what is drawn is what
 * scores. It reads the state and never writes to it; the overlay (pills, the sight and the breath ring, tags, the coach,
 * finishes, the controls bar) is the 2D renderer's own `drawFlightOverlay`.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
} from "three";

import type { BullseyeState } from "@/lib/arcade/bullseye";
import type { CanvasSize } from "@/lib/arcade/engine";
import { BULLSEYE_REV_COMEBACK, FP_ARROWS, FP_BOSS_HALF, FP_CH, FP_DONE, FP_FACE_R, FP_HOOP_R, FP_HOOP_Z, FP_MARK, FP_RING, FP_X_R, fpBossAt, type FpState } from "@/lib/arcade/flight10";
import {
  drawFlightBackdrop, drawFlightNear, drawFlightOverlay, fpBarHeight, fpFestoonBulbs, fpLightOf, fpLive, fpNewView, fpSignedLook, fpWorldCamera,
  FP_BOLLARD_H, FP_BOLLARD_X, FP_BOLLARD_ZS, FP_DECK_HALF, FP_DECK_LEN, FP_FESTOON_Z,
} from "@/lib/arcade/flight10.renderer";
import { FP_Z_SCALE } from "@/lib/arcade/flightLayout";
import { createHost, type ThreeHost } from "../host";
import { applyLighting } from "../lighting";
import { FIELD_3D } from "./field3d.data";
import { archeryFieldOn } from "./field3d";
import { loadLook } from "./lookKit3d";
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

/** The World Archery face: ten rings each FP_RING wide (the texture's edge is FP_FACE_R) and the X ring. */
function faceTexture(): CanvasTexture | null {
  const colours = ["#f6cf3c", "#f6cf3c", "#e8423c", "#e8423c", "#2f8fd8", "#2f8fd8", "#1c1c1e", "#1c1c1e", "#f4f1ea", "#f4f1ea"];
  return paint(512, 512, (ctx) => {
    const R = 256;
    for (let k = 10; k >= 1; k--) {
      ctx.fillStyle = colours[k - 1]!;
      ctx.beginPath();
      ctx.arc(R, R, (R * k * FP_RING) / FP_FACE_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = k === 7 || k === 8 ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.3)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(60,40,0,0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(R, R, (R * FP_X_R) / FP_FACE_R, 0, Math.PI * 2);
    ctx.stroke();
  });
}

/** The straw boss's face: pale straw with radial strands. */
function strawTexture(): CanvasTexture | null {
  return paint(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(100, 100, 10, 128, 128, 130);
    g.addColorStop(0, "#f2d79a");
    g.addColorStop(1, "#c79a52");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(120,80,30,0.35)";
    for (let k = 0; k < 90; k++) {
      const a = (k / 90) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40);
      ctx.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128);
      ctx.stroke();
    }
  });
}

/** The deck's clear-coated planks (running toward the boss). */
function plankTexture(): CanvasTexture | null {
  return paint(256, 512, (ctx) => {
    ctx.fillStyle = "#7e5a3d";
    ctx.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = `rgba(${110 + ((x * 7) % 40)},${76 + ((x * 3) % 25)},48,0.4)`;
      ctx.fillRect(x, 0, 23, 512);
      ctx.fillStyle = "rgba(40,24,12,0.55)";
      ctx.fillRect(x + 23, 0, 1, 512);
      ctx.fillRect(x, (x * 37) % 512, 23, 1);
    }
  });
}

/** The camera for the full canvas: the world camera (canvas less the controls bar) drawn in the canvas's top part. */
function fullCanvasCamera(size: CanvasSize): CameraMatrices {
  const cam = fpWorldCamera(size);
  const bar = fpBarHeight(size.height);
  const S = new Float64Array(16);
  S[0] = 1;
  S[5] = (size.height - bar) / size.height;
  S[13] = bar / size.height;
  S[10] = 1;
  S[15] = 1;
  const proj = mul(S, cam.proj);
  return { ...cam, proj, viewProj: mul(proj, cam.view), height: size.height };
}

const z = (rangeCm: number) => -rangeCm * FP_Z_SCALE;

class Flight3dView implements ThreeView<BullseyeState> {
  private boss = new Group();
  private hoop = new Group();
  private hoopRing: Mesh;
  private hoopHalo: Sprite | null = null;
  private gold = new MeshStandardMaterial({ color: "#f6c445", emissive: new Color("#8a5c08"), emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.3 });
  private goldLit = new MeshStandardMaterial({ color: "#ffd65a", emissive: new Color("#d09018"), emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.25 });
  private lamps: MeshBasicMaterial[] = [];
  private inner: Mesh;
  private back: CanvasTexture | null = null;
  private backKey = "";
  private disposeLights: () => void;

  constructor(private host: ThreeHost) {
    const scene = host.scene;
    scene.background = new Color("#e8b27c");
    this.disposeLights = applyLighting(host.renderer, scene, "sunset", 900, { centre: [0, 0, z(900)], half: 260, mapSize: 1024, radius: 4 });
    const lamp = () => {
      const m = new MeshBasicMaterial({ color: "#fff0c2" });
      this.lamps.push(m);
      return m;
    };
    // The deck: planks from the line toward the boss, brass edges with their strip lights, the gold shooting line.
    const len = FP_DECK_LEN * FP_Z_SCALE;
    const deck = new Mesh(new BoxGeometry(FP_DECK_HALF * 2, 3, len), new MeshStandardMaterial({ color: "#ffffff", map: plankTexture(), roughness: 0.35, metalness: 0.05 }));
    deck.position.set(0, -1.5, -len / 2);
    deck.receiveShadow = true;
    scene.add(deck);
    for (const side of [-1, 1]) {
      const edge = new Mesh(new BoxGeometry(2.5, 3.5, len), lamp());
      edge.position.set(side * FP_DECK_HALF, 0.2, -len / 2);
      scene.add(edge);
    }
    const line = new Mesh(new BoxGeometry(FP_DECK_HALF * 2, 0.6, 1.5), this.gold);
    line.position.set(0, 0.3, z(60));
    scene.add(line);
    // The lane bollards and their lamps.
    const dark = new MeshStandardMaterial({ color: "#1d1a18", roughness: 0.6 });
    for (const bz of FP_BOLLARD_ZS) {
      for (const side of [-1, 1]) {
        const post = new Mesh(new CylinderGeometry(4.5, 4.5, FP_BOLLARD_H, 14), dark);
        post.position.set(side * FP_BOLLARD_X, FP_BOLLARD_H / 2, z(bz));
        post.castShadow = true;
        scene.add(post);
        const cap = new Mesh(new CylinderGeometry(4.6, 4.6, 3, 14), lamp());
        cap.position.set(side * FP_BOLLARD_X, FP_BOLLARD_H - 1.5, z(bz));
        scene.add(cap);
      }
    }
    // The festoon of bulbs across the range.
    for (const b of fpFestoonBulbs()) {
      const bulb = new Mesh(new SphereGeometry(3, 10, 8), lamp());
      bulb.position.set(b.x, b.h - 4, z(FP_FESTOON_Z));
      scene.add(bulb);
    }
    // The boss: a straw drum on an A-frame, the face on its front, the lane card on top (the group sits at the face's
    // centre; its local z is toward the camera).
    const straw = new Mesh(new CylinderGeometry(FP_BOSS_HALF, FP_BOSS_HALF, 30, 40), new MeshStandardMaterial({ color: "#d9b06a", roughness: 0.95 }));
    straw.rotation.x = Math.PI / 2;
    straw.position.z = -15;
    straw.castShadow = true;
    this.boss.add(straw);
    const front = new Mesh(new CircleGeometry(FP_BOSS_HALF, 40), new MeshStandardMaterial({ color: "#ffffff", map: strawTexture(), roughness: 0.95 }));
    front.position.z = 0.2;
    this.boss.add(front);
    const face = new Mesh(new CircleGeometry(FP_FACE_R, 64), new MeshStandardMaterial({ color: "#ffffff", map: faceTexture(), roughness: 0.7 }));
    face.position.z = 0.5;
    this.boss.add(face);
    this.inner = new Mesh(new CircleGeometry(FP_RING, 32), new MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 0.85 }));
    this.inner.position.z = 0.7;
    this.inner.visible = false;
    this.boss.add(this.inner);
    const card = new Mesh(new BoxGeometry(22, 13, 1), new MeshStandardMaterial({ color: "#f4efe2", roughness: 0.8 }));
    card.position.set(0, FP_BOSS_HALF + 9, 0);
    this.boss.add(card);
    const leg = new MeshStandardMaterial({ color: "#7a4e28", roughness: 0.8 });
    for (const side of [-1, 0, 1]) {
      const h = FP_CH + 8;
      const l = new Mesh(new BoxGeometry(5, h, 5), leg);
      l.position.set(side * FP_BOSS_HALF * 0.85, -h / 2 + 8, side === 0 ? -30 : -2);
      l.rotation.z = side * -0.16;
      this.boss.add(l);
    }
    scene.add(this.boss);
    // The hoop on its pole.
    // The gold ring on the sim's radius, a dark backing ring just behind it and a warm halo, so it reads against the face.
    this.hoopRing = new Mesh(new TorusGeometry(FP_HOOP_R, 1.6, 12, 48), this.gold);
    const backing = new Mesh(new TorusGeometry(FP_HOOP_R, 2.4, 10, 48), new MeshBasicMaterial({ color: "#1a1004", transparent: true, opacity: 0.8 }));
    backing.position.z = -1.5;
    this.hoopRing.add(backing);
    this.hoop.add(this.hoopRing);
    const haloMap = paint(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 20, 64, 64, 64);
      g.addColorStop(0, "rgba(255,214,106,0.9)");
      g.addColorStop(0.45, "rgba(255,214,106,0.35)");
      g.addColorStop(1, "rgba(255,214,106,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    if (haloMap) {
      this.hoopHalo = new Sprite(new SpriteMaterial({ map: haloMap, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.5 }));
      this.hoopHalo.scale.set(FP_HOOP_R * 4.4, FP_HOOP_R * 4.4, 1);
      this.hoopRing.add(this.hoopHalo);
    }
    const pole = new Mesh(new CylinderGeometry(0.9, 0.9, 1, 8), new MeshStandardMaterial({ color: "#e9e3d6", roughness: 0.5 }));
    pole.name = "pole";
    this.hoop.add(pole);
    scene.add(this.hoop);
  }

  draw(state: Readonly<BullseyeState>, size: CanvasSize, ratio: number): void {
    const s = state as unknown as FpState;
    if (!s.setup) return;
    const view = fpLive.view ?? fpNewView();
    view.size = { width: size.width, height: size.height };
    const light = fpLightOf(s);
    const key = `${size.width}x${size.height}:${light}`;
    if (key !== this.backKey) {
      this.back?.dispose();
      this.back = paint(Math.round(size.width), Math.round(size.height), (ctx) => drawFlightBackdrop(ctx, size, light));
      if (this.back) this.host.scene.background = this.back;
      this.backKey = key;
    }
    const plan = s.setup.arrows[Math.min(s.arrowIndex, FP_ARROWS - 1)]!;
    const boss = fpBossAt(plan, s.tick);
    this.boss.position.set(boss.x / 256, FP_CH + boss.y / 256, z(plan.d));
    this.inner.visible = light > 1;
    const hoop = plan.hoop && s.phase !== FP_DONE ? plan.hoop : null;
    this.hoop.visible = !!hoop;
    if (hoop) {
      const hy = FP_CH + hoop.y / 256;
      this.hoop.position.set(hoop.x / 256, 0, z(FP_HOOP_Z));
      this.hoopRing.position.y = hy;
      this.hoopRing.material = s.flight?.hoop === 1 ? this.goldLit : this.gold;
      if (this.hoopHalo) (this.hoopHalo.material as SpriteMaterial).opacity = s.flight?.hoop === 1 ? 0.85 : 0.5;
      const pole = this.hoop.getObjectByName("pole") as Mesh;
      pole.scale.y = Math.max(1, hy - FP_HOOP_R);
      pole.position.y = (hy - FP_HOOP_R) / 2;
    }
    const on = Math.min(1, light);
    for (const m of this.lamps) m.color.setRGB(0.3 + 0.7 * on, (0.27 + 0.67 * on), (0.2 + 0.56 * on));
    this.host.setCamera(fullCanvasCamera(size));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<BullseyeState>, size: CanvasSize): void {
    const s = state as unknown as FpState;
    const view = fpLive.view ?? fpNewView();
    drawFlightNear(ctx, s, size, view);
    drawFlightOverlay(ctx, s, size, view);
  }

  dispose(): void {
    this.disposeLights();
    this.back?.dispose();
    this.host.dispose();
  }
}

const isFlight = (state: BullseyeState) => (state as unknown as FpState).fp === FP_MARK && ((state as unknown as FpState).rev ?? 0) >= BULLSEYE_REV_COMEBACK;

/** The packed models, and the field behind them: the 2D look's own picture, already fetched for the round. */
const LOOK = { ...FIELD_3D, field: "/sports/flightpath/field.webp" } as const;

export const threeView: ThreeViewModule<BullseyeState> = {
  // Today's stamp plays on the signed archery field (field3d.ts); bullRev 10 keeps the golden-hour range above.
  supports: (state) => isFlight(state),
  preload: () =>
    loadLook(LOOK).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    if (!isFlight(state)) return null;
    const signed = fpSignedLook(state as unknown as FpState);
    const parts = signed ? await loadLook(LOOK) : null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return parts ? archeryFieldOn(host, parts) : new Flight3dView(host);
  },
};
