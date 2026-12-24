/**
 * Swish's 3D booth (binRev 10, the comeback; display only): the signed gallery's boardwalk at sunset
 * (docs/mockups/retired-return-dec-2026/bintoss/ on draft PR 754) built from three.js's own shapes and painted textures,
 * so nothing is fetched but three.js. The weathered deck, the white rail and its string of warm bulbs, the set-up's
 * items (the red rubber pad, the books on their barrel stool, the stacked crates, the glass shelf on its stand, the desk
 * fan on its box), the galvanised bucket (on its cart on Expert) and the baseball; the sky, the ferris wheel and the sea
 * are the 2D renderer's own backdrop.
 *
 * Every piece stands where the sim's shapes are (scene units are the sim's px, swishLayout.ts), and the camera is the
 * same matrices the 2D fallback and the pointer use (swWorldCamera), so what is drawn is what collides and the touch maps
 * the same either way. It reads the state and never writes to it; the overlay (pills, tags, the reticle, the coach,
 * finishes, the Call switch) is the 2D renderer's own `drawSwishOverlay`.
 */
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from "three";

import type { BinTossState } from "@/lib/arcade/binToss";
import type { CanvasSize } from "@/lib/arcade/engine";
import {
  BINTOSS_REV_COMEBACK, SW_BALL_R, SW_BOOKS, SW_CRATE, SW_FAN, SW_FLY, SW_GLASS, SW_GLASS_MID, SW_GLASS_RISE, SW_GLASS_T, SW_ITEMS, SW_LEG_R, SW_PAD, SW_RAIL_Z, SW_RIM_H, SW_RIM_R,
  SW_SHOW, SW_DONE, SW_THROWS, swBucketAt, swItemAt, type SwSetup, type SwState,
} from "@/lib/arcade/swish10";
import { SW_BOOK_STACK, SW_FAN_HEAD_R, SW_FAN_HEAD_Y, SW_FAN_STAND_H, SW_STOOL_H, drawSwishBackdrop, drawSwishOverlay, drawSwishStreams, swBallPoint, swBarHeight, swLive, swNewView, swWorldCamera } from "@/lib/arcade/swish10.renderer";
import { createHost, type ThreeHost } from "../host";
import { loadLook } from "./lookKit3d";
import { SWISHHALL_3D } from "./swishhall3d.data";
import { swishHallOn } from "./swishhall3d";
import { swSignedLook } from "@/lib/arcade/swishLook.renderer";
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

/** The deck's weathered planks (running up the deck). */
function plankTexture(): CanvasTexture | null {
  return paint(512, 512, (ctx) => {
    ctx.fillStyle = "#a8774d";
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 16) {
      ctx.fillStyle = `rgba(${120 + ((x * 7) % 40)},${80 + ((x * 3) % 25)},50,0.35)`;
      ctx.fillRect(x, 0, 15, 512);
      ctx.fillStyle = "rgba(60,34,18,0.55)";
      ctx.fillRect(x + 15, 0, 1, 512);
      const seam = (x * 37) % 512;
      ctx.fillRect(x, seam, 15, 1);
    }
  });
}

/** The red pad's rubber dots. */
/** The glass shelf's cracks: a white star of jagged lines from its middle (shown once it has taken its one bank). */
function crackTexture(): CanvasTexture | null {
  return paint(256, 128, (ctx) => {
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128, 64);
      let x = 128;
      let y = 64;
      for (let k = 0; k < 6; k++) {
        x += Math.cos(a + ((k * 37 + i * 11) % 10) / 10 - 0.5) * 18;
        y += Math.sin(a + ((k * 23 + i * 7) % 10) / 10 - 0.5) * 12;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

function padTexture(): CanvasTexture | null {
  return paint(64, 128, (ctx) => {
    ctx.fillStyle = "#d8343a";
    ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = "rgba(120,10,20,0.5)";
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) ctx.fillRect(x, y, 2, 2);
  });
}

/** The camera for the full canvas: the world camera (canvas less the controls bar) drawn in the canvas's top part. */
function fullCanvasCamera(size: CanvasSize): CameraMatrices {
  const cam = swWorldCamera(size);
  const bar = swBarHeight(size.height);
  const S = new Float64Array(16);
  S[0] = 1;
  S[5] = (size.height - bar) / size.height;
  S[13] = bar / size.height;
  S[10] = 1;
  S[15] = 1;
  const proj = mul(S, cam.proj);
  return { ...cam, proj, viewProj: mul(proj, cam.view), height: size.height };
}

const wood = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.75 });

class Swish3dView implements ThreeView<BinTossState> {
  private items = new Group();
  private itemMeshes: Group[] = [];
  private builtFor = -1;
  private bucket = new Group();
  private rimMat = new MeshStandardMaterial({ color: "#eef1f4", metalness: 0.8, roughness: 0.25 });
  private goldMat = new MeshStandardMaterial({ color: "#ffd65a", emissive: new Color("#b07a10"), emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.3 });
  private rim: Mesh;
  private cart: Mesh;
  private ball: Mesh;
  private shadow: Mesh;
  private bulbs: Mesh[] = [];
  private back: CanvasTexture | null = null;
  private backKey = "";
  private disposeLights: () => void;

  constructor(private host: ThreeHost) {
    const scene = host.scene;
    scene.background = new Color("#1a1020");
    this.disposeLights = applyLighting(host.renderer, scene, "studio", 900, { centre: [0, 0, -260], half: 320, mapSize: 1024, radius: 4 });
    // The deck, from under the camera to the rail.
    const planks = plankTexture();
    const deck = new Mesh(new BoxGeometry(900, 6, SW_RAIL_Z + 240), new MeshStandardMaterial({ color: "#ffffff", map: planks, roughness: 0.85 }));
    deck.position.set(0, -3, -(SW_RAIL_Z - 240) / 2);
    deck.receiveShadow = true;
    scene.add(deck);
    // The rail: two long rails and the posts, white; the bulbs along the top.
    const white = new MeshStandardMaterial({ color: "#f3efe8", roughness: 0.6 });
    for (const [h, t] of [[78, 5], [50, 4]] as const) {
      const rail = new Mesh(new BoxGeometry(900, t, 4), white);
      rail.position.set(0, h - t / 2, -SW_RAIL_Z);
      scene.add(rail);
    }
    for (let x = -400; x <= 400; x += 64) {
      const post = new Mesh(new BoxGeometry(4, 80, 4), white);
      post.position.set(x, 40, -SW_RAIL_Z);
      post.castShadow = true;
      scene.add(post);
    }
    for (let x = -400; x <= 400; x += 34) {
      const bulb = new Mesh(new SphereGeometry(2.2, 10, 8), new MeshBasicMaterial({ color: "#fff4d6" }));
      bulb.position.set(x, 86, -SW_RAIL_Z);
      scene.add(bulb);
      this.bulbs.push(bulb);
    }
    scene.add(this.items);
    // The galvanised bucket: an open tapered shell to the rim's height, ribs and a rolled rim.
    const shell = new LatheGeometry([new Vector2(0, 0), new Vector2(SW_RIM_R - 2, 0), new Vector2(SW_RIM_R, SW_RIM_H), new Vector2(SW_RIM_R - 1.5, SW_RIM_H), new Vector2(SW_RIM_R - 3.5, 2), new Vector2(0, 2)], 40);
    const steel = new MeshStandardMaterial({ color: "#c3cad2", metalness: 0.85, roughness: 0.32 });
    const body = new Mesh(shell, steel);
    body.castShadow = true;
    body.receiveShadow = true;
    this.bucket.add(body);
    for (const h of [12, 28]) {
      const rib = new Mesh(new TorusGeometry(SW_RIM_R - 2 + (2 * h) / SW_RIM_H, 0.8, 6, 40), steel);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = h;
      this.bucket.add(rib);
    }
    this.rim = new Mesh(new TorusGeometry(SW_RIM_R, 1.2, 8, 48), this.rimMat);
    this.rim.rotation.x = Math.PI / 2;
    this.rim.position.y = SW_RIM_H;
    this.bucket.add(this.rim);
    scene.add(this.bucket);
    this.cart = new Mesh(new BoxGeometry((SW_RIM_R + 4) * 2, 4, (SW_RIM_R + 4) * 2), wood("#8a5c33"));
    this.cart.position.y = 2;
    this.cart.visible = false;
    scene.add(this.cart);
    this.ball = new Mesh(new SphereGeometry(SW_BALL_R, 24, 16), new MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.55 }));
    this.ball.castShadow = true;
    scene.add(this.ball);
    this.shadow = new Mesh(new CircleGeometry(SW_BALL_R, 20), new MeshBasicMaterial({ color: "#1e0f06", transparent: true, opacity: 0.3 }));
    this.shadow.rotation.x = -Math.PI / 2;
    scene.add(this.shadow);
  }

  /** The set-up's items as meshes (rebuilt when a new throw comes into hand). */
  private build(setup: SwSetup, n: number): void {
    if (this.builtFor === n) return;
    for (const g of this.itemMeshes) this.items.remove(g);
    this.itemMeshes = [];
    const pad = padTexture();
    for (const it of setup.items) {
      const k = SW_ITEMS[it.kind]!;
      const g = new Group();
      const box = (w: number, h: number, d: number, y: number, m: MeshStandardMaterial | MeshPhysicalMaterial) => {
        const mesh = new Mesh(new BoxGeometry(w, h, d), m);
        mesh.position.y = y;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        g.add(mesh);
        return mesh;
      };
      if (it.kind === SW_PAD) box(k.hw * 2, k.h1, k.hd * 2, k.h1 / 2, new MeshStandardMaterial({ color: "#ffffff", map: pad, roughness: 0.7 }));
      else if (it.kind === SW_BOOKS) {
        // The gallery's stack (as the 2D view): a barrel stool with two dark hoops, then four thick books with cream pages.
        box(k.hw * 2, SW_STOOL_H, k.hd * 2, SW_STOOL_H / 2, wood("#a86a37"));
        for (const h of [SW_STOOL_H * 0.22, SW_STOOL_H * 0.78]) box(k.hw * 2 + 0.4, 1.6, k.hd * 2 + 0.4, h, new MeshStandardMaterial({ color: "#3a2212", roughness: 0.6 }));
        let h0 = SW_STOOL_H;
        for (const [c, h] of SW_BOOK_STACK) {
          box(k.hw * 2 - 1, h * 0.55, k.hd * 2 - 1, h0 + h / 2, new MeshStandardMaterial({ color: "#f6ecd6", roughness: 0.8 }));
          box(k.hw * 2, h * 0.24, k.hd * 2, h0 + h * 0.12, wood(c));
          box(k.hw * 2, h * 0.24, k.hd * 2, h0 + h * 0.88, wood(c));
          box(0.8, h, k.hd * 2, h0 + h / 2, wood(c)).position.x = -k.hw + 0.4;
          h0 += h;
        }
      } else if (it.kind === SW_CRATE) {
        box(k.hw * 2, k.h1 / 2 - 0.5, k.hd * 2, k.h1 / 4, wood("#c08a4c"));
        box(k.hw * 2, k.h1 / 2 - 0.5, k.hd * 2, (k.h1 * 3) / 4, wood("#c99654"));
      } else if (it.kind === SW_GLASS) {
        // The glass shelf, as the gallery's: the sim's tilted slab (sheared so every point is exactly SW_GLASS_T either side
        // of its centre line, which rises SW_GLASS_RISE over each half-length toward +u, the group's +x), clear glass with
        // bright cyan edges along its two long top edges, on a cream post under its middle. Cracks show on its top.
        const shear = new Matrix4().makeShear(SW_GLASS_RISE / k.hw, 0, 0, 0, 0, 0);
        const slabGeo = new BoxGeometry(k.hw * 2, SW_GLASS_T * 2, k.hd * 2);
        slabGeo.applyMatrix4(shear);
        const slab = new Mesh(slabGeo, new MeshPhysicalMaterial({ color: "#bfe8ff", transmission: 0.75, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0, clearcoat: 1, ior: 1.5 }));
        slab.position.y = SW_GLASS_MID;
        g.add(slab);
        for (const side of [-1, 1]) {
          const edgeGeo = new BoxGeometry(k.hw * 2, 1, 1);
          edgeGeo.applyMatrix4(shear);
          const edge = new Mesh(edgeGeo, new MeshBasicMaterial({ color: "#9ff0ff", transparent: true, opacity: 0.9 }));
          edge.position.set(0, SW_GLASS_MID + SW_GLASS_T - 0.5, side * (k.hd - 0.5));
          g.add(edge);
        }
        const crack = new Mesh(new PlaneGeometry(k.hw * 1.6, k.hd * 1.8), new MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false }));
        crack.rotation.x = -Math.PI / 2;
        crack.position.y = SW_GLASS_MID + SW_GLASS_T + 0.3;
        crack.visible = false;
        crack.name = "crack";
        g.add(crack);
        const leg = new Mesh(new CylinderGeometry(SW_LEG_R, SW_LEG_R, SW_GLASS_MID - SW_GLASS_T, 8), new MeshStandardMaterial({ color: "#e7dcc6", roughness: 0.5 }));
        leg.position.set(0, (SW_GLASS_MID - SW_GLASS_T) / 2, 0);
        g.add(leg);
      } else if (it.kind === SW_FAN) {
        // The gallery's desk fan (as the 2D view, inside its round post): a wooden stand, a teal base and stem, and its head
        // facing along the stream (the group's +x): a motor behind, a chrome cage and three pale blades that turn.
        box(11, SW_FAN_STAND_H, 11, SW_FAN_STAND_H / 2, wood("#b8864e"));
        const teal = new MeshPhysicalMaterial({ color: "#2fa6a0", roughness: 0.3, clearcoat: 1 });
        const base = new Mesh(new CylinderGeometry(6.2, 6.5, 3, 24), teal);
        base.position.y = SW_FAN_STAND_H + 1.5;
        g.add(base);
        const stem = new Mesh(new CylinderGeometry(1.4, 1.6, SW_FAN_HEAD_Y - SW_FAN_STAND_H - 3, 10), teal);
        stem.position.y = (SW_FAN_HEAD_Y + SW_FAN_STAND_H + 3) / 2;
        g.add(stem);
        const head = new Group();
        head.position.y = SW_FAN_HEAD_Y;
        head.rotation.y = Math.PI / 2;
        g.add(head);
        const motor = new Mesh(new SphereGeometry(4.5, 16, 12), teal);
        motor.scale.z = 1.2;
        motor.position.z = -3;
        head.add(motor);
        const chrome = new MeshStandardMaterial({ color: "#d8dde2", roughness: 0.3, metalness: 1 });
        for (const f of [0.35, 0.65, 1]) {
          const ringMesh = new Mesh(new TorusGeometry(SW_FAN_HEAD_R * f, 0.35, 6, 40), chrome);
          ringMesh.position.z = 2;
          head.add(ringMesh);
        }
        for (let i = 0; i < 8; i++) {
          const spoke = new Mesh(new BoxGeometry(0.4, SW_FAN_HEAD_R, 0.4), chrome);
          spoke.position.z = 2;
          spoke.rotation.z = (i / 8) * Math.PI * 2;
          spoke.translateY(SW_FAN_HEAD_R / 2);
          head.add(spoke);
        }
        const blades = new Group();
        blades.position.z = 1.2;
        blades.name = "blades";
        head.add(blades);
        for (let i = 0; i < 3; i++) {
          const blade = new Mesh(new CircleGeometry(SW_FAN_HEAD_R * 0.86, 20, 0, 0.9), new MeshStandardMaterial({ color: "#eef6f6", transparent: true, opacity: 0.8, side: DoubleSide, roughness: 0.4 }));
          blade.rotation.z = (i / 3) * Math.PI * 2;
          blades.add(blade);
        }
      }
      this.items.add(g);
      this.itemMeshes.push(g);
    }
    this.builtFor = n;
  }

  draw(state: Readonly<BinTossState>, size: CanvasSize, ratio: number): void {
    const s = state as SwState;
    if (!s.setups) return;
    const view = swLive.view ?? swNewView();
    view.size = { width: size.width, height: size.height };
    const n = Math.min(s.throwIndex, SW_THROWS - 1);
    const setup = s.setups[n]!;
    this.build(setup, n);
    const last = s.throws.at(-1);
    const win = s.ended === 1 && !!last?.in;
    const light = s.ended ? (win ? 1.6 : 0) : 1;
    const key = `${size.width}x${size.height}:${light}`;
    if (key !== this.backKey) {
      this.back?.dispose();
      this.back = paint(Math.round(size.width), Math.round(size.height), (ctx) => drawSwishBackdrop(ctx, size, 0, light));
      if (this.back) this.host.scene.background = this.back;
      this.backKey = key;
    }
    // The glass shows its cracks once the ball has banked off it (as the 2D view: in flight, landing or done).
    const cracked = (s.ball?.glass ?? 0) >= 1 && (s.phase === SW_FLY || s.phase === SW_SHOW || s.phase === SW_DONE);
    setup.items.forEach((it, i) => {
      const g = this.itemMeshes[i];
      if (!g) return;
      const p = swItemAt(it, s.tick);
      g.position.set(p.x / 256, 0, -p.z / 256);
      g.rotation.y = (p.ang / 65536) * Math.PI * 2;
      const crack = g.getObjectByName("crack");
      if (crack) crack.visible = cracked;
      const blades = g.getObjectByName("blades");
      if (blades) blades.rotation.z = -s.tick * 0.35;
    });
    const bk = swBucketAt(setup, s.tick);
    this.bucket.position.set(bk.x / 256, 0, -bk.z / 256);
    this.cart.visible = setup.per > 0;
    this.cart.position.set(bk.x / 256, 2, -bk.z / 256);
    this.rim.material = (s.phase === SW_SHOW || s.phase === SW_DONE) && last?.in ? this.goldMat : this.rimMat;
    this.bulbs.forEach((bulb, i) => {
      const on = light === 0 ? 0.15 : light > 1 ? ((i + Math.floor(s.tick / 6)) % 3 === 0 ? 1 : 0.6) : 0.9;
      (bulb.material as MeshBasicMaterial).color.setRGB(on, on * 0.92, on * 0.74);
    });
    const p = swBallPoint(s);
    this.ball.visible = !!p;
    this.shadow.visible = !!p;
    if (p) {
      this.ball.position.set(p[0], p[1], p[2]);
      this.shadow.position.set(p[0], 0.3, p[2]);
    }
    this.host.setCamera(fullCanvasCamera(size));
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<BinTossState>, size: CanvasSize): void {
    const s = state as SwState;
    const last = s.throws?.at(-1);
    if (s.ended && !(s.ended === 1 && last?.in)) {
      ctx.fillStyle = "rgba(14,6,12,0.42)";
      ctx.fillRect(0, 0, size.width, size.height - swBarHeight(size.height));
    }
    drawSwishStreams(ctx, state, size);
    drawSwishOverlay(ctx, state, size, swLive.view ?? swNewView());
  }

  dispose(): void {
    this.disposeLights();
    this.back?.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<BinTossState> = {
  // Today's stamp plays in the signed office (swishhall3d.ts); binRev 10 and 11 keep the boardwalk above.
  supports: (state) => (state.rev ?? 0) >= BINTOSS_REV_COMEBACK,
  preload: () =>
    loadLook(SWISHHALL_3D).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    if ((state.rev ?? 0) < BINTOSS_REV_COMEBACK) return null;
    const signed = swSignedLook(state);
    const parts = signed ? await loadLook(SWISHHALL_3D) : null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return parts ? swishHallOn(host, parts) : new Swish3dView(host);
  },
};
