/**
 * Crazy Golf's 3D view (the signed redesign, gallery #715 round 3, Dec 2026; golfRev 5; display only, never read by
 * the sim or the server). Built procedurally after the gallery's three.js (docs/mockups/sports-gallery/src/golfScene.js
 * on the gallery branch), over the real hole the sim plays: one evening light (the sun just above the horizon behind
 * the course, a warm low key, a dusky violet fill, the lamp posts and the party bulbs on), the felt with its mowing
 * stripes, ponds and bunkers painted from the sim's own shapes, the stone fence, timber walls, the red-and-white
 * windmill whose sails sweep its doorway on the sim's tick, the castle with its gate, torches and blue roofs, the landing
 * pads, the cup and the gold flag, neighbouring holes with striped tunnels out to the screen's edges, trees and lawn.
 *
 * Every colliding piece stands on its collision bounds (minigolf3dLayout.ts, three-free, so three-minigolf-check
 * projects the same numbers): the ball at the sim's radius, the walls on their segments, the buildings on their boxes,
 * towers, boulders and planters on their circles, the pads on theirs.
 *
 * The cameras come from the layout: low behind the ball while aiming (the gold putter at the ball, the preview's dots
 * on the felt to the first bounce or a chip's arc in the air, each with its gold ring), swinging up behind the ball as
 * it rolls, low by the cup at a win, high over a ball that stopped short at a loss. The overhead plan (the MAP button,
 * the open map, each hole's start) is the same scene through the plan camera, drawn into its box in a second pass. Over
 * the world the stage's 2D canvas draws the signed HUD (minigolfV5.renderer.ts drawMinigolfHudV5).
 *
 * The view's canvas covers the whole arena slot (the play area down to the Putt / Chip switch, full width), not only
 * the world box, so the scene runs to the screen's edges; the HUD and the pointer keep the world box's own px.
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferAttribute,
  type Material,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import {
  MG_AIM,
  MG_CUP_R,
  MG_MILL_H,
  MG_MILL_PHI,
  MG_PAD_ABSORB,
  MG_PAD_SPRING,
  MG_PAUSE,
  MG_TUNNEL_R,
  MINIGOLF_W,
  mgInSandV3,
  mgInWaterV3,
  mgMillAngle,
  MINIGOLF_REV_CLUB,
  type MgHole,
  type MinigolfState,
} from "@/lib/arcade/minigolf";
import { golfClubPose } from "@/lib/arcade/golfClub";
import { V3_SAIL_W } from "@/lib/arcade/minigolfHolesV3";
import { MG5_MAP_BTN, MG5_VIEW_H, MG_PRESENT, drawMinigolfHudV5, mg5CardAge, mg5Hole, mg5Outcome, mg5PlanMarks, mg5PlanRect, mg5Preview, mg5StartShrink, mg5Track, MG_PRESENT_TIP } from "@/lib/arcade/minigolfV5.renderer";
import { createHost, type ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import { project, type CameraMatrices, type Vec3 } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { MG3D_BALL_R, MG3D_M, MG3D_PIN_H, mg3dBallLift, mg3dCamera, mg3dPlanCamera, mg3dPoint, mg3dUnits, mg3dViewDir, mg3dWalls } from "./minigolf3dLayout";

const M = MG3D_M;
/** golfRev 7: the height the club swings about (m), where the hands hold it. */
const CLUB_PIVOT = 0.8;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (k: number) => {
  const t = clamp(k, 0, 1);
  return t * t * (3 - 2 * t);
};

/** A seeded random stream (display only: the same trees and bulbs every time). */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { repeat?: [number, number]; srgb?: boolean } = {}): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = new CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = SRGBColorSpace;
  if (opts.repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  t.anisotropy = 4;
  return t;
}

/** Speckled noise over a base colour (stone, lawn, paths). */
function noiseTex(base: string, amount: number, seed: number, repeat: [number, number]): CanvasTexture {
  return canvasTex(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const r = rng(seed);
      for (let i = 0; i < 900; i++) {
        const v = r();
        g.fillStyle = v < 0.5 ? `rgba(0,0,0,${(amount * r()).toFixed(3)})` : `rgba(255,255,255,${(amount * 0.6 * r()).toFixed(3)})`;
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    },
    { repeat },
  );
}

/**
 * The night sky (Joe's review of #764: the gallery's lit night course, not a sunset): deep navy overhead with stars, a
 * dusky violet low over the trees, the dark ground below the horizon.
 */
function skyTex(): CanvasTexture {
  return canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#0A0F2C");
    gr.addColorStop(0.28, "#141B48");
    gr.addColorStop(0.42, "#232D66");
    gr.addColorStop(0.48, "#3E3A74");
    gr.addColorStop(0.5, "#5A4C86");
    gr.addColorStop(0.53, "#16182A");
    gr.addColorStop(1, "#0C0F0C");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const r = rng(23);
    for (let i = 0; i < 320; i++) {
      const y = r() * h * 0.44;
      g.fillStyle = `rgba(255,255,240,${(0.25 + r() * 0.65 * (1 - y / (h * 0.5))).toFixed(3)})`;
      const d = r() < 0.12 ? 1.6 : 1;
      g.fillRect(r() * w, y, d, d);
    }
  });
}

function glowTex(): CanvasTexture {
  return canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,255,255,0.5)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
}

/** Red-and-white (or blue-and-white) stripes: the windmill's planks, the tunnels, the pin. */
function stripeTex(a: string, b: string, n: number, vertical = false): CanvasTexture {
  return canvasTex(64, 64, (g, w, h) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 === 0 ? a : b;
      if (vertical) g.fillRect((i * w) / n, 0, w / n + 1, h);
      else g.fillRect(0, (i * h) / n, w, h / n + 1);
    }
  });
}

/** The flag's cloth (m): the gallery's. */
const FLAG_W = 0.55;
const FLAG_H = 0.36;

const MARGIN = 70;
const TEX_K = 2;

/**
 * The hole's ground (world px box + MARGIN): the paved path round the course, the felt inside the outline with its
 * mowing stripes across the line of play, the bunkers and ponds painted from the sim's own tests (mgInSandV3 /
 * mgInWaterV3) at 1 px, the hills' and swells' light, the slopes' chevrons, the tunnels' mouths, the pads and the cup.
 */
function groundTex(h: MgHole): { tex: CanvasTexture; x0: number; y0: number; w: number; hgt: number } {
  const x0 = h.box.x - MARGIN;
  const y0 = h.box.y - MARGIN;
  const w = h.box.w + 2 * MARGIN;
  const hgt = h.box.h + 2 * MARGIN;
  const tex = canvasTex(Math.round(w * TEX_K), Math.round(hgt * TEX_K), (g) => {
    g.scale(TEX_K, TEX_K);
    g.translate(-x0, -y0);
    // The lawn round the course (the paths run beside it: buildHole).
    g.fillStyle = "#2E5A2C";
    g.fillRect(x0, y0, w, hgt);
    const r = rng((h.holeId ?? 7) * 31 + 5);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,20,0,0.16)" : "rgba(220,255,200,0.06)";
      g.fillRect(x0 + r() * w, y0 + r() * hgt, 1.2, 1.2);
    }
    // The felt.
    const poly = h.poly.map((v) => v / 256);
    g.save();
    g.beginPath();
    for (let i = 0; i < poly.length; i += 2) (i === 0 ? g.moveTo : g.lineTo).call(g, poly[i]!, poly[i + 1]!);
    g.closePath();
    g.clip();
    g.fillStyle = "#3FAE4A";
    g.fillRect(x0, y0, w, hgt);
    const ax = (h.cup.x - h.tee.x) / 256;
    const ay = (h.cup.y - h.tee.y) / 256;
    const al = Math.hypot(ax, ay) || 1;
    g.save();
    g.translate(h.tee.x / 256, h.tee.y / 256);
    g.rotate(Math.atan2(ay / al, ax / al));
    g.fillStyle = "#4BBD55";
    for (let d = -800; d < 800; d += 64) g.fillRect(d, -800, 32, 1600);
    g.restore();
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,40,0,0.10)" : "rgba(230,255,200,0.08)";
      g.fillRect(x0 + r() * w, y0 + r() * hgt, 1, 2);
    }
    for (const hl of h.hills ?? []) {
      const gr = g.createRadialGradient(hl.x / 256 - hl.r / 1024, hl.y / 256 - hl.r / 1024, 0, hl.x / 256, hl.y / 256, hl.r / 256);
      gr.addColorStop(0, "rgba(255,250,210,0.28)");
      gr.addColorStop(0.7, "rgba(255,250,210,0.06)");
      gr.addColorStop(1, "rgba(0,30,0,0.18)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(hl.x / 256, hl.y / 256, hl.r / 256, 0, Math.PI * 2);
      g.fill();
    }
    for (const sw of h.swells ?? []) {
      const gr = g.createRadialGradient(sw.x / 256, sw.y / 256, 0, sw.x / 256, sw.y / 256, sw.r / 256);
      gr.addColorStop(0, sw.k > 0 ? "rgba(0,30,0,0.16)" : "rgba(255,250,210,0.16)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(sw.x / 256, sw.y / 256, sw.r / 256, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "rgba(255,255,255,0.16)";
    g.lineWidth = 2;
    for (const sl of h.slopes) {
      const cx = (sl.x0 + sl.x1) / 512;
      const cy = (sl.y0 + sl.y1) / 512;
      const l = Math.hypot(sl.ax, sl.ay) || 1;
      const dx = sl.ax / l;
      const dy = sl.ay / l;
      for (let k = -1; k <= 1; k++) {
        const ox = cx + dx * k * 16;
        const oy = cy + dy * k * 16;
        g.beginPath();
        g.moveTo(ox - dx * 6 - dy * 8, oy - dy * 6 + dx * 8);
        g.lineTo(ox, oy);
        g.lineTo(ox - dx * 6 + dy * 8, oy - dy * 6 - dx * 8);
        g.stroke();
      }
    }
    g.restore();
    // Bunkers and ponds, exactly the sim's shapes (1 px cells, smoothed when drawn up).
    const bx0 = Math.floor(h.box.x) - 4;
    const by0 = Math.floor(h.box.y) - 4;
    const bw = Math.ceil(h.box.w) + 8;
    const bh = Math.ceil(h.box.h) + 8;
    const mask = document.createElement("canvas");
    mask.width = bw;
    mask.height = bh;
    const mg = mask.getContext("2d")!;
    const img = mg.createImageData(bw, bh);
    const hasSand = (h.sands?.length ?? 0) > 0;
    const hasWater = h.ponds.length > 0;
    if (hasSand || hasWater) {
      for (let y = 0; y < bh; y++)
        for (let x = 0; x < bw; x++) {
          const ux = (bx0 + x + 0.5) * 256;
          const uy = (by0 + y + 0.5) * 256;
          const o = (y * bw + x) * 4;
          if (hasWater && mgInWaterV3(h, ux, uy)) {
            img.data[o] = 29;
            img.data[o + 1] = 111;
            img.data[o + 2] = 154;
            img.data[o + 3] = 255;
          } else if (hasSand && mgInSandV3(h, ux, uy)) {
            img.data[o] = 224;
            img.data[o + 1] = 196;
            img.data[o + 2] = 138;
            img.data[o + 3] = 255;
          }
        }
      mg.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(mask, bx0, by0, bw, bh);
    }
    // Bridges' decks.
    for (const b of h.bridges ?? []) {
      g.fillStyle = "#8A6A44";
      g.fillRect(b.x0 / 256, b.y0 / 256, (b.x1 - b.x0) / 256, (b.y1 - b.y0) / 256);
      g.strokeStyle = "rgba(40,24,10,0.5)";
      g.lineWidth = 1;
      const across = b.x1 - b.x0 > b.y1 - b.y0;
      for (let d = 0; d < (across ? b.x1 - b.x0 : b.y1 - b.y0) / 256; d += 6) {
        g.beginPath();
        if (across) {
          g.moveTo(b.x0 / 256 + d, b.y0 / 256);
          g.lineTo(b.x0 / 256 + d, b.y1 / 256);
        } else {
          g.moveTo(b.x0 / 256, b.y0 / 256 + d);
          g.lineTo(b.x1 / 256, b.y0 / 256 + d);
        }
        g.stroke();
      }
    }
    // Tunnels' mouths: the entrance dark, the exit ringed.
    for (const t of h.tunnels ?? []) {
      g.fillStyle = "#0B0B0E";
      g.beginPath();
      g.arc(t.x / 256, t.y / 256, MG_TUNNEL_R, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.6)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(t.ox / 256, t.oy / 256, MG_TUNNEL_R, 0, Math.PI * 2);
      g.stroke();
    }
    // The landing pads, each exactly its sim circle.
    for (const p of h.pads ?? []) {
      const x = p.x / 256;
      const y = p.y / 256;
      const rr = p.r / 256;
      g.save();
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      if (p.kind === MG_PAD_ABSORB) {
        g.fillStyle = "#2B2F4A";
        g.fill();
        g.strokeStyle = "rgba(160,170,230,0.6)";
        g.lineWidth = 1.2;
        for (const k of [0.95, 0.66, 0.33]) {
          g.beginPath();
          g.arc(x, y, rr * k, 0, Math.PI * 2);
          g.stroke();
        }
      } else if (p.kind === MG_PAD_SPRING) {
        const gr = g.createRadialGradient(x, y, 1, x, y, rr);
        gr.addColorStop(0, "#FFD27A");
        gr.addColorStop(1, "#E2562E");
        g.fillStyle = gr;
        g.fill();
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.lineWidth = 1.5;
        for (const k of [0.8, 0.55, 0.3]) {
          g.beginPath();
          g.arc(x, y, rr * k, 0, Math.PI * 2);
          g.stroke();
        }
      } else {
        g.fillStyle = "#E8B53A";
        g.fill();
        const dx = p.dx / 4096;
        const dy = p.dy / 4096;
        g.strokeStyle = "#3A2A08";
        g.lineWidth = 2.6;
        g.lineCap = "round";
        g.lineJoin = "round";
        const tip = { x: x + dx * rr * 0.6, y: y + dy * rr * 0.6 };
        g.beginPath();
        g.moveTo(x - dx * rr * 0.6, y - dy * rr * 0.6);
        g.lineTo(tip.x, tip.y);
        g.moveTo(tip.x - (dx * 0.5 - dy * 0.45) * rr * 0.6, tip.y - (dy * 0.5 + dx * 0.45) * rr * 0.6);
        g.lineTo(tip.x, tip.y);
        g.lineTo(tip.x - (dx * 0.5 + dy * 0.45) * rr * 0.6, tip.y - (dy * 0.5 - dx * 0.45) * rr * 0.6);
        g.stroke();
      }
      g.restore();
    }
    // The cup: its white lip and the dark hole.
    const cx = h.cup.x / 256;
    const cy = h.cup.y / 256;
    g.fillStyle = "#F4F1E8";
    g.beginPath();
    g.arc(cx, cy, MG_CUP_R + 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#050505";
    g.beginPath();
    g.arc(cx, cy, MG_CUP_R, 0, Math.PI * 2);
    g.fill();
    // The tee mat.
    g.fillStyle = "rgba(20,60,26,0.55)";
    g.fillRect(h.tee.x / 256 - 14, h.tee.y / 256 - 14, 28, 28);
  });
  return { tex, x0, y0, w, hgt };
}

/** A box between two world points (px) `half` px either side, `h` m tall from `y0` m. */
function wallMesh(ax: number, ay: number, bx: number, by: number, half: number, ext: number, h: number, mat: Material, y0 = 0): Mesh {
  const l = Math.hypot(bx - ax, by - ay);
  const geo = new BoxGeometry((l + 2 * ext) * M, h, 2 * half * M);
  const m = new Mesh(geo, mat);
  m.position.set(((ax + bx) / 2) * M, y0 + h / 2, ((ay + by) / 2) * M);
  m.rotation.y = -Math.atan2(by - ay, bx - ax);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

interface Mill {
  hub: Group;
  m: NonNullable<MgHole["windmills"]>[number];
}

/** The parts of a hole (rebuilt for each hole). */
interface HoleParts {
  group: Group;
  mills: Mill[];
  owned: { dispose(): void }[];
  flag: Mesh;
  flagBase: Float32Array;
  pin: Group;
  lamps: PointLight[];
  /** The lamps' glows, turned to face the camera each frame. */
  bills: Object3D[];
}

/** Shared materials (built once). */
interface Mats {
  stone: MeshStandardMaterial;
  cap: MeshStandardMaterial;
  timber: MeshStandardMaterial;
  white: MeshStandardMaterial;
  castle: MeshStandardMaterial;
  red: MeshStandardMaterial;
  roofBrown: MeshStandardMaterial;
  roofBlue: MeshStandardMaterial;
  rock: MeshStandardMaterial;
  pot: MeshStandardMaterial;
  leaf: MeshStandardMaterial;
  trunk: MeshStandardMaterial;
  felt: MeshStandardMaterial;
  lattice: MeshStandardMaterial;
  bulb: MeshStandardMaterial;
  bulbWarm: MeshStandardMaterial;
  torch: MeshStandardMaterial;
  pole: MeshStandardMaterial;
  stripeRed: MeshStandardMaterial;
  stripeBlue: MeshStandardMaterial;
  pin: MeshStandardMaterial;
  gold: MeshStandardMaterial;
  path: MeshStandardMaterial;
  crown: MeshStandardMaterial;
  globe: MeshBasicMaterial;
  bulbLit: MeshBasicMaterial;
  pool: MeshBasicMaterial;
  halo: MeshBasicMaterial;
  wire: LineBasicMaterial;
}

function buildMats(owned: { dispose(): void }[], glow: Texture): Mats {
  const t = <T extends Texture>(x: T): T => {
    owned.push(x);
    return x;
  };
  const latticeTex = t(
    canvasTex(64, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#E6D3B0";
      g.fillRect(0, 0, 7, h);
      g.fillRect(w - 7, 0, 7, h);
      for (let y = 0; y < h; y += 22) g.fillRect(0, y, w, 5);
      g.fillStyle = "rgba(230,211,176,0.35)";
      g.fillRect(7, 0, w - 14, h);
    }),
  );
  return {
    stone: new MeshStandardMaterial({ map: t(noiseTex("#E2CFC4", 0.22, 4, [3, 1])), roughness: 0.85 }),
    cap: new MeshStandardMaterial({ color: 0xfaf1e8, roughness: 0.6 }),
    timber: new MeshStandardMaterial({ map: t(noiseTex("#7A5236", 0.35, 9, [2, 1])), roughness: 0.8 }),
    white: new MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.7 }),
    castle: new MeshStandardMaterial({ map: t(noiseTex("#D9C8C4", 0.25, 6, [2, 2])), roughness: 0.9 }),
    red: new MeshStandardMaterial({ map: t(stripeTex("#C8283A", "#F1ECE2", 10, true)), roughness: 0.7 }),
    roofBrown: new MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.8 }),
    roofBlue: new MeshStandardMaterial({ color: 0x2f5fb8, roughness: 0.5 }),
    rock: new MeshStandardMaterial({ map: t(noiseTex("#8C8C88", 0.4, 11, [1, 1])), roughness: 0.95, flatShading: true }),
    pot: new MeshStandardMaterial({ color: 0xb4643c, roughness: 0.8 }),
    leaf: new MeshStandardMaterial({ color: 0x55703a, roughness: 0.9, flatShading: true }),
    trunk: new MeshStandardMaterial({ color: 0x3a2418, roughness: 0.9 }),
    felt: new MeshStandardMaterial({ map: t(stripeTex("#3FAE4A", "#4BBD55", 8)), roughness: 0.95 }),
    lattice: new MeshStandardMaterial({ map: latticeTex, transparent: true, alphaTest: 0.3, side: DoubleSide, roughness: 0.8 }),
    bulb: new MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xfff1d0, emissiveIntensity: 2.2 }),
    bulbWarm: new MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffc070, emissiveIntensity: 2.0 }),
    torch: new MeshStandardMaterial({ color: 0xffa040, emissive: 0xff8a2a, emissiveIntensity: 3 }),
    pole: new MeshStandardMaterial({ color: 0x15161a, roughness: 0.5, metalness: 0.4 }),
    stripeRed: new MeshStandardMaterial({ map: t(stripeTex("#D8314C", "#F4F1E8", 8, true)), roughness: 0.6, side: DoubleSide }),
    stripeBlue: new MeshStandardMaterial({ map: t(stripeTex("#3A6FD0", "#F4F1E8", 8, true)), roughness: 0.6, side: DoubleSide }),
    pin: new MeshStandardMaterial({ map: t(stripeTex("#C8283A", "#F4F1E8", 8)), roughness: 0.5 }),
    gold: new MeshStandardMaterial({ color: 0xe2b450, metalness: 0.85, roughness: 0.3 }),
    path: new MeshStandardMaterial({ map: t(noiseTex("#C9B48E", 0.25, 6, [1, 8])), roughness: 0.95 }),
    crown: new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }),
    // The lit things glow in every tier (unlit: the lite tier's Lambert would drop an emissive).
    globe: new MeshBasicMaterial({ color: 0xffe9be, toneMapped: false }),
    bulbLit: new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    pool: new MeshBasicMaterial({ map: glow, color: 0xffcf8a, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false }),
    halo: new MeshBasicMaterial({ map: glow, color: 0xfff0c8, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }),
    wire: new LineBasicMaterial({ color: 0x1a1a1a }),
  };
}

/** A half-pipe tunnel in stripes (the neighbouring holes' props). */
function tunnelProp(mat: Material): Mesh {
  const m = new Mesh(new CylinderGeometry(0.32, 0.32, 0.9, 20, 1, true, 0, Math.PI), mat);
  m.rotation.z = Math.PI / 2;
  m.rotation.y = Math.PI / 2;
  m.castShadow = true;
  return m;
}

function buildHole(h: MgHole, mats: Mats, scene: Object3D, glow: Texture, software: boolean, number: number): HoleParts {
  const owned: { dispose(): void }[] = [];
  const group = new Group();
  scene.add(group);
  const geos: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => {
    geos.push(x);
    return x;
  };
  // The ground.
  const gt = groundTex(h);
  owned.push(gt.tex);
  const ground = new Mesh(keep(new PlaneGeometry(gt.w * M, gt.hgt * M)), new MeshStandardMaterial({ map: gt.tex, roughness: 0.95 }));
  owned.push(ground.material as Material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((gt.x0 + gt.w / 2) * M, 0, (gt.y0 + gt.hgt / 2) * M);
  ground.receiveShadow = true;
  group.add(ground);
  // The walls, on their collision bounds.
  for (const w of mg3dWalls(h)) {
    const mat = w.kind === "fence" ? mats.stone : w.kind === "log" ? mats.timber : w.kind === "castle" ? mats.castle : w.kind === "mill" ? mats.white : mats.stone;
    const mesh = wallMesh(w.ax, w.ay, w.bx, w.by, w.half, w.ext, w.h, mat);
    keep(mesh.geometry);
    group.add(mesh);
    if (w.kind === "fence" || w.kind === "tall") {
      const cap = wallMesh(w.ax, w.ay, w.bx, w.by, w.half, w.ext, 0.035, mats.cap, w.h);
      keep(cap.geometry);
      group.add(cap);
    }
    if (w.kind === "castle") {
      // Battlements along the top.
      const l = Math.hypot(w.bx - w.ax, w.by - w.ay);
      for (let d = 6; d < l - 4; d += 14) {
        const k = d / l;
        const x = w.ax + (w.bx - w.ax) * k;
        const y = w.ay + (w.by - w.ay) * k;
        const b = new Mesh(keep(new BoxGeometry(7 * M, 0.1, 2 * w.half * M)), mats.castle);
        b.position.set(x * M, w.h + 0.05, y * M);
        b.rotation.y = -Math.atan2(w.by - w.ay, w.bx - w.ax);
        group.add(b);
      }
    }
  }
  // The buildings on the gates.
  const mills: Mill[] = [];
  for (const g of h.gates ?? []) {
    const ax = g.across;
    if (g.kind === "castle") {
      // The arch over the gate (above any chip's flight), torches either side.
      const half = g.half / 256;
      const cx = g.cx / 256;
      const cy = g.cy / 256;
      const lintel = new Mesh(keep(new BoxGeometry((ax ? 2 * half + 4 : 18 * 0.5) * M, 0.14, (ax ? 18 * 0.5 : 2 * half + 4) * M)), mats.castle);
      lintel.position.set(cx * M, 0.62, cy * M);
      group.add(lintel);
      for (const side of [-1, 1]) {
        const tx = ax ? cx + side * (half + 6) : cx;
        const ty = ax ? cy : cy + side * (half + 6);
        const torch = new Mesh(keep(new SphereGeometry(0.035, 10, 8)), mats.torch);
        torch.position.set(tx * M, 0.5, ty * M + (ax ? 0.1 : 0));
        group.add(torch);
      }
    } else {
      // The windmill: its house on the boxes, the tower and roof above the doorway behind the sails' plane.
      const boxes = g.boxes ?? [];
      for (const b of boxes) {
        const w = (b.x1 - b.x0) / 256;
        const d = (b.y1 - b.y0) / 256;
        const house = new Mesh(keep(new BoxGeometry(w * M, 0.6, d * M)), mats.red);
        house.position.set(((b.x0 + b.x1) / 512) * M, 0.3, ((b.y0 + b.y1) / 512) * M);
        house.castShadow = true;
        house.receiveShadow = true;
        group.add(house);
      }
      if (boxes.length === 2) {
        const x0 = Math.min(boxes[0]!.x0, boxes[1]!.x0) / 256;
        const x1 = Math.max(boxes[0]!.x1, boxes[1]!.x1) / 256;
        const y0 = Math.min(boxes[0]!.y0, boxes[1]!.y0) / 256;
        const y1 = Math.max(boxes[0]!.y1, boxes[1]!.y1) / 256;
        // The lintel over the doorway (above a chip) and the tower on the house, set back from the sails' plane.
        const lintel = new Mesh(keep(new BoxGeometry((x1 - x0) * M, 0.12, (y1 - y0) * M)), mats.red);
        lintel.position.set(((x0 + x1) / 2) * M, 0.66, ((y0 + y1) / 2) * M);
        group.add(lintel);
        const span = Math.min(x1 - x0, y1 - y0) * M;
        const towerR = span * 0.42;
        const tower = new Mesh(keep(new CylinderGeometry(towerR * 0.72, towerR, 1.0, 12)), mats.red);
        tower.position.set(((x0 + x1) / 2) * M, 1.22, ((y0 + y1) / 2) * M);
        tower.castShadow = true;
        group.add(tower);
        const roof = new Mesh(keep(new ConeGeometry(towerR * 0.95, 0.55, 12)), mats.roofBrown);
        roof.position.set(((x0 + x1) / 2) * M, 1.995, ((y0 + y1) / 2) * M);
        roof.castShadow = true;
        group.add(roof);
      }
    }
  }
  for (const m of h.windmills ?? []) {
    // The sails turn in the wall's plane (1 px in front of the house, on the side away from it) about a hub
    // MG_MILL_H (m.h) above the doorway: a sail pointing φ from straight down meets the felt H·tan φ along the wall,
    // exactly where the sim puts its foot (mgSails).
    const H = (m.h ?? MG_MILL_H) * M;
    const L = H / Math.cos((MG_MILL_PHI / 65536) * Math.PI * 2) + 0.04;
    const hub = new Group();
    // The house stands on the wall's −across side (minigolfHolesV3.ts), so the sails turn 1 px to its + side.
    const off = 1 * M;
    hub.position.set((m.x / 256) * M + (m.across ? 0 : off), H, (m.y / 256) * M + (m.across ? off : 0));
    const sw = (m.sw ?? V3_SAIL_W) * M;
    for (let k = 0; k < 4; k++) {
      const arm = new Group();
      const blade = new Mesh(keep(new PlaneGeometry(sw, L)), mats.lattice);
      blade.position.y = -L / 2;
      arm.add(blade);
      const spar = new Mesh(keep(new BoxGeometry(0.03, L, 0.03)), mats.timber);
      spar.position.y = -L / 2;
      arm.add(spar);
      for (let b = 1; b <= 3; b++) {
        const bulb = new Mesh(keep(new SphereGeometry(0.022, 8, 6)), mats.bulb);
        bulb.position.set(sw / 2, (-L * b) / 4, 0);
        arm.add(bulb);
      }
      if (!m.across) arm.rotation.y = Math.PI / 2;
      arm.userData["k"] = k;
      hub.add(arm);
    }
    const cap = new Mesh(keep(new SphereGeometry(0.06, 12, 10)), mats.gold);
    hub.add(cap);
    group.add(hub);
    mills.push({ hub, m });
  }
  // Towers (castle), boulders and planters on their circles.
  const towers = new Set(h.towers ?? []);
  for (const t of h.towers ?? []) {
    const r = (t.r / 256) * M;
    const body = new Mesh(keep(new CylinderGeometry(r, r, 1.15, 16)), mats.castle);
    body.position.set((t.x / 256) * M, 0.575, (t.y / 256) * M);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);
    const roof = new Mesh(keep(new ConeGeometry(r, 0.5, 16)), mats.roofBlue);
    roof.position.set((t.x / 256) * M, 1.4, (t.y / 256) * M);
    group.add(roof);
    const pennant = new Mesh(keep(new PlaneGeometry(0.16, 0.09)), mats.stripeRed);
    pennant.position.set((t.x / 256) * M + 0.08, 1.75, (t.y / 256) * M);
    group.add(pennant);
    const mast = new Mesh(keep(new CylinderGeometry(0.008, 0.008, 0.25, 6)), mats.pole);
    mast.position.set((t.x / 256) * M, 1.72, (t.y / 256) * M);
    group.add(mast);
  }
  for (const c of h.planters) {
    if (towers.has(c)) continue;
    const r = (c.r / 256) * M;
    const pot = new Mesh(keep(new CylinderGeometry(r, r * 0.9, 0.22, 16)), mats.pot);
    pot.position.set((c.x / 256) * M, 0.11, (c.y / 256) * M);
    pot.castShadow = true;
    group.add(pot);
    const bush = new Mesh(keep(new IcosahedronGeometry(r * 0.92, 1)), mats.leaf);
    bush.position.set((c.x / 256) * M, 0.22 + r * 0.6, (c.y / 256) * M);
    bush.scale.y = 0.8;
    bush.castShadow = true;
    group.add(bush);
  }
  for (const c of h.rocks) {
    const r = (c.r / 256) * M;
    const rock = new Mesh(keep(new IcosahedronGeometry(r, 0)), mats.rock);
    rock.position.set((c.x / 256) * M, r * 0.45, (c.y / 256) * M);
    rock.scale.y = 0.65;
    rock.castShadow = true;
    group.add(rock);
  }
  // Spring pads stand a little proud (a coiled rim on the pad's own circle).
  for (const p of h.pads ?? []) {
    if (p.kind !== MG_PAD_SPRING) continue;
    const r = (p.r / 256) * M;
    const rim = new Mesh(keep(new TorusGeometry(r - 0.012, 0.012, 8, 28)), mats.white);
    rim.rotation.x = Math.PI / 2;
    rim.position.set((p.x / 256) * M, 0.012, (p.y / 256) * M);
    group.add(rim);
  }
  // Tunnels: a striped hoop over each mouth; loops: the loop standing over its lane.
  for (const t of h.tunnels ?? []) {
    for (const [x, y, mat] of [[t.x, t.y, mats.stripeRed], [t.ox, t.oy, mats.stripeBlue]] as const) {
      const hoop = new Mesh(keep(new TorusGeometry(MG_TUNNEL_R * M * 1.25, 0.02, 8, 20, Math.PI)), mat);
      hoop.position.set((x / 256) * M, 0, (y / 256) * M);
      group.add(hoop);
    }
  }
  for (const l of h.loops ?? []) {
    const ax = l.ax / 256;
    const ay = l.ay / 256;
    const bx = l.bx / 256;
    const by = l.by / 256;
    const R = (Math.hypot(bx - ax, by - ay) / 2) * M;
    const loop = new Mesh(keep(new TorusGeometry(Math.max(0.15, R), 0.025, 8, 32)), mats.stripeBlue);
    loop.position.set(((ax + bx) / 2) * M, Math.max(0.15, R), ((ay + by) / 2) * M);
    loop.rotation.y = -Math.atan2(by - ay, bx - ax);
    group.add(loop);
  }
  // The pin and the big gold flag with the hole's number (the gallery's: a 1.5 m pin, a 0.55 × 0.36 m cloth at its
  // top), its cloth turned each frame to the camera at a win and back down the hole otherwise (draw()).
  const pin = new Group();
  const pole = new Mesh(keep(new CylinderGeometry(0.018, 0.018, MG3D_PIN_H, 8)), mats.pin);
  pole.position.y = MG3D_PIN_H / 2;
  pole.castShadow = true;
  pin.add(pole);
  const flagTex = canvasTex(128, 84, (g, w, hh) => {
    g.fillStyle = "#F2C75C";
    g.fillRect(0, 0, w, hh);
    g.fillStyle = "rgba(120,70,10,0.18)";
    g.fillRect(0, hh - 8, w, 8);
    g.fillStyle = "#1A1408";
    g.font = "900 62px Archivo, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(number), w / 2, hh / 2 + 4);
  });
  owned.push(flagTex);
  const flagMat = new MeshStandardMaterial({ map: flagTex, side: DoubleSide, roughness: 0.7 });
  owned.push(flagMat);
  const flagGeo = keep(new PlaneGeometry(FLAG_W, FLAG_H, 14, 4));
  flagGeo.translate(FLAG_W / 2, 0, 0);
  const flag = new Mesh(flagGeo, flagMat);
  flag.position.set(0.016, MG3D_PIN_H - FLAG_H / 2, 0);
  flag.castShadow = true;
  pin.add(flag);
  const cup = mg3dUnits(h.cup.x, h.cup.y);
  pin.position.set(cup[0], 0, cup[2]);
  group.add(pin);
  const flagBase = new Float32Array((flagGeo.attributes["position"] as BufferAttribute).array);
  // Round the hole, the gallery's lit night course (golfScene.js buildCourse): a path along each long side, lamp posts
  // between the fence and the paths with strings of coloured bulbs sagging from post to post and a warm pool of light
  // under each lamp, the neighbouring holes with their striped tunnels beyond the paths, and a wood of trees beyond
  // them and behind the cup. Posts, globes, bulbs, pools and trees are instanced (a few draw calls for all of them).
  const r = rng((h.holeId ?? 3) * 977 + 13);
  const bx0 = h.box.x * M;
  const by0 = h.box.y * M;
  const bw = h.box.w * M;
  const bh = h.box.h * M;
  const mat4 = new Matrix4();
  const quat = new Quaternion();
  const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) => mat4.compose(new Vector3(x, y, z), quat, new Vector3(sx, sy, sz));
  for (const side of [-1, 1]) {
    const path = new Mesh(keep(new PlaneGeometry(1.2, bh + 6)), mats.path);
    path.rotation.x = -Math.PI / 2;
    path.position.set(side < 0 ? bx0 - 1.15 : bx0 + bw + 1.15, 0.003, by0 + bh / 2);
    path.receiveShadow = true;
    group.add(path);
  }
  const perSide = Math.max(3, Math.ceil(bh / 4.5) + 1);
  const posts: [number, number][] = [];
  for (let i = 0; i < perSide; i++) for (const side of [0, 1]) posts.push([side ? bx0 + bw + 0.4 : bx0 - 0.4, by0 - 0.4 + ((bh + 0.8) * i) / (perSide - 1)]);
  const poles = new InstancedMesh(keep(new CylinderGeometry(0.045, 0.065, 3.0, 8)), mats.pole, posts.length);
  const globes = new InstancedMesh(keep(new SphereGeometry(0.2, 14, 10)), mats.globe, posts.length);
  const pools = new InstancedMesh(keep(new CircleGeometry(1.8, 28)), mats.pool, posts.length);
  pools.renderOrder = 1;
  const haloGeo = keep(new PlaneGeometry(1.5, 1.5));
  posts.forEach(([x, z], i) => {
    poles.setMatrixAt(i, at(x, 1.5, z));
    globes.setMatrixAt(i, at(x, 3.1, z));
    quat.setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
    pools.setMatrixAt(i, at(x, 0.008, z));
    quat.identity();
    const halo = new Mesh(haloGeo, mats.halo);
    halo.position.set(x, 3.1, z);
    halo.userData["billboard"] = 1;
    group.add(halo);
  });
  poles.castShadow = true;
  group.add(poles, globes, pools);
  const bulbCols = [0xffd26a, 0xff6a8a, 0x6ad7ff, 0x8aff8a].map((c) => new Color(c));
  const strings: number[] = [];
  const bulbAt: Vec3[] = [];
  for (const side of [0, 1]) {
    for (let i = 0; i + 1 < perSide; i++) {
      const a = posts[i * 2 + side]!;
      const b = posts[(i + 1) * 2 + side]!;
      let prev: Vec3 | null = null;
      for (let k = 0; k <= 12; k++) {
        const u = k / 12;
        const p: Vec3 = [a[0] + (b[0] - a[0]) * u, 2.85 - Math.sin(u * Math.PI) * 0.35, a[1] + (b[1] - a[1]) * u];
        if (k > 0 && k < 12) bulbAt.push(p);
        if (prev) strings.push(...prev, ...p);
        prev = p;
      }
    }
  }
  const bulbs = new InstancedMesh(keep(new SphereGeometry(0.045, 8, 6)), mats.bulbLit, bulbAt.length);
  bulbAt.forEach((p, i) => {
    bulbs.setMatrixAt(i, at(p[0], p[1], p[2]));
    bulbs.setColorAt(i, bulbCols[i % bulbCols.length]!);
  });
  group.add(bulbs);
  const wireGeo = keep(new BufferGeometry());
  wireGeo.setAttribute("position", new Float32BufferAttribute(strings, 3));
  group.add(new LineSegments(wireGeo, mats.wire));
  const lamps: PointLight[] = [];
  if (!software) {
    for (const [x, z] of [posts[0]!, posts[posts.length - 1]!]) {
      const l = new PointLight(0xffd59a, 4, 7, 1.6);
      l.position.set(x, 2.9, z);
      group.add(l);
      lamps.push(l);
    }
  }
  for (const side of [-1, 1]) {
    const cx = side < 0 ? bx0 - 3.0 : bx0 + bw + 3.0;
    const strip = new Mesh(keep(new PlaneGeometry(1.6, bh + 2)), mats.felt);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(cx, 0.002, by0 + bh / 2);
    strip.receiveShadow = true;
    group.add(strip);
    for (const e of [-0.85, 0.85]) {
      const rail = new Mesh(keep(new BoxGeometry(0.1, 0.18, bh + 2)), mats.stone);
      rail.position.set(cx + e, 0.09, by0 + bh / 2);
      rail.castShadow = true;
      group.add(rail);
    }
    const tun = tunnelProp(side < 0 ? mats.stripeRed : mats.stripeBlue);
    keep(tun.geometry);
    tun.position.set(cx, 0, by0 + bh * (side < 0 ? 0.62 : 0.35));
    group.add(tun);
    const far = new Mesh(keep(new PlaneGeometry(1.6, bh + 2)), mats.felt);
    far.rotation.x = -Math.PI / 2;
    far.position.set(cx + side * 3.2, 0.002, by0 + bh / 2);
    group.add(far);
  }
  // The wood: along both sides beyond the neighbouring holes, and behind the cup's end (none at the tee's end, where
  // the plan camera stands).
  const cupEnd = h.cup.y > h.tee.y ? 1 : -1;
  const trees: [number, number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side < 0 ? bx0 - 7.6 - r() * 8 : bx0 + bw + 7.6 + r() * 8;
    const z = cupEnd > 0 ? by0 - 2 + r() * (bh + 10) : by0 - 8 + r() * (bh + 10);
    trees.push([x, z, 1.3 + r() * 1.4]);
  }
  for (let i = 0; i < 12; i++) {
    const x = bx0 - 5 + r() * (bw + 10);
    const z = cupEnd > 0 ? by0 + bh + 3.5 + r() * 6 : by0 - 3.5 - r() * 6;
    trees.push([x, z, 1.6 + r() * 1.5]);
  }
  const trunks = new InstancedMesh(keep(new CylinderGeometry(0.08, 0.12, 0.8, 6)), mats.trunk, trees.length);
  const crowns = new InstancedMesh(keep(new IcosahedronGeometry(1, 1)), mats.crown, trees.length * 3);
  const leaf = new Color();
  trees.forEach(([x, z, sc], i) => {
    trunks.setMatrixAt(i, at(x, 0.4 * sc, z, sc));
    leaf.setHSL(0.3 + r() * 0.05, 0.45, 0.2 + r() * 0.07);
    for (let j = 0; j < 3; j++) {
      const rr = (0.55 - j * 0.1) * sc;
      crowns.setMatrixAt(i * 3 + j, at(x + (r() - 0.5) * 0.3 * sc, (1.0 + j * 0.38) * sc, z + (r() - 0.5) * 0.3 * sc, rr));
      crowns.setColorAt(i * 3 + j, leaf);
    }
  });
  group.add(trunks, crowns);
  owned.push(...geos);
  const bills: Object3D[] = [];
  group.traverse((o) => {
    if (o.userData["billboard"]) bills.push(o);
  });
  return { group, mills, owned, flag, flagBase, pin, lamps, bills };
}

class MinigolfView implements ThreeView<MinigolfState> {
  private readonly owned: { dispose(): void }[] = [];
  private readonly mats: Mats;
  private readonly glow: Texture;
  private hole: HoleParts | null = null;
  private holeKey = "";
  private readonly ball: Mesh;
  private readonly halo: Mesh;
  private readonly putter: Group;
  /** golfRev 7's club for a chip. */
  private readonly wedge: Group;
  private readonly dots: Mesh[] = [];
  private readonly shadows: Mesh[] = [];
  private readonly ring: Mesh;
  private readonly sun: DirectionalLight;
  private readonly fill: DirectionalLight;
  private fit = { w: 0, h: 0, ox: 0, oy: 0, key: "", frames: 0 };
  private roll = 0;
  private lastBall = { x: 0, y: 0 };

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement) {
    const scene = host.scene;
    this.glow = glowTex();
    this.owned.push(this.glow);
    this.mats = buildMats(this.owned, this.glow);
    scene.background = new Color(0x10143a);
    scene.fog = new Fog(0x1f1d44, 20, 60);
    const skyT = skyTex();
    this.owned.push(skyT);
    const sky = new Mesh(new SphereGeometry(90, 24, 16), new MeshBasicMaterial({ map: skyT, side: BackSide, fog: false, depthWrite: false }));
    sky.renderOrder = -1;
    scene.add(sky);
    // The dusky violet fill from the sky and a soft key from the tee's side (the evening's lamps on the near faces), so
    // the walls, stone and felt read as the mockup's even evening light; the sun stays the warm rim behind the course.
    scene.add(new HemisphereLight(0xb4b4f2, 0x4a4434, 1.6));
    this.fill = new DirectionalLight(0xfff0e0, 1.35);
    scene.add(this.fill, this.fill.target);
    // The warm floodlight from beyond the course (the gallery's low key; no longer a sunset's orange).
    this.sun = new DirectionalLight(0xffc58c, 1.7);
    this.sun.castShadow = !host.software;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    scene.add(this.sun, this.sun.target);
    const lawn = new Mesh(new PlaneGeometry(160, 160), new MeshStandardMaterial({ map: noiseTex("#2E5A2C", 0.3, 2, [40, 40]), roughness: 1 }));
    this.owned.push((lawn.material as MeshStandardMaterial).map!);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.012;
    lawn.receiveShadow = true;
    scene.add(lawn);
    // The ball: white, a gold band, a soft halo on the felt.
    const bandTex = canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = "#F4F2EE";
      g.fillRect(0, 0, w, h);
      const r = rng(17);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = "rgba(120,110,140,0.22)";
        g.beginPath();
        g.arc(r() * w, r() * h, 1.6, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#D9A93E";
      g.fillRect(0, h * 0.44, w, h * 0.12);
    });
    this.owned.push(bandTex);
    this.ball = new Mesh(new SphereGeometry(MG3D_BALL_R, 32, 24), new MeshPhysicalMaterial({ map: bandTex, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
    this.ball.castShadow = true;
    scene.add(this.ball);
    this.halo = new Mesh(new CircleGeometry(MG3D_BALL_R * 2.6, 24), new MeshBasicMaterial({ map: this.glow, color: 0xfff3c4, transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false }));
    this.halo.rotation.x = -Math.PI / 2;
    scene.add(this.halo);
    // The gold putter.
    this.putter = new Group();
    const head = new Mesh(new BoxGeometry(0.16, 0.05, 0.05), this.mats.gold);
    head.position.set(-0.05, 0.025, 0);
    head.castShadow = true;
    this.putter.add(head);
    // The shaft rises from the head's heel up and a little to the left, short of the camera (the mockup's: the head at
    // the ball's right, the shaft leaning away past the ball).
    const heel = new Vector3(-0.05, 0.04, -0.01);
    const top = new Vector3(0.1, 0.86, -0.14);
    const along = top.clone().sub(heel);
    const shaft = new Mesh(new CylinderGeometry(0.008, 0.008, along.length(), 8), new MeshStandardMaterial({ color: 0x3a4090, metalness: 0.5, roughness: 0.4 }));
    shaft.position.copy(heel.clone().add(top).multiplyScalar(0.5));
    shaft.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
    this.putter.add(shaft);
    const grip = new Mesh(new CylinderGeometry(0.019, 0.017, 0.22, 8), new MeshStandardMaterial({ color: 0x15161a, roughness: 0.8 }));
    grip.position.copy(top.clone().sub(along.clone().normalize().multiplyScalar(0.11)));
    grip.quaternion.copy(shaft.quaternion);
    this.putter.add(grip);
    scene.add(this.putter);
    // golfRev 7's wedge: the putter's shaft and grip on a lofted steel blade.
    this.wedge = new Group();
    const blade = new Mesh(new BoxGeometry(0.13, 0.085, 0.016), new MeshStandardMaterial({ color: 0xaeb6c4, metalness: 0.85, roughness: 0.28 }));
    blade.position.set(-0.05, 0.036, -0.002);
    blade.rotation.x = -0.85;
    blade.castShadow = true;
    this.wedge.add(blade, shaft.clone(), grip.clone());
    this.wedge.visible = false;
    scene.add(this.wedge);
    // The aim preview: dots on the felt or in the air (with their shadows), the gold ring.
    const dotGeo = new SphereGeometry(0.022, 10, 8);
    const dotMat = new MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    const flatGeo = new CircleGeometry(0.024, 12);
    const flatMat = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    const shadeMat = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
    for (let i = 0; i < 40; i++) {
      const d = new Mesh(dotGeo, dotMat);
      d.visible = false;
      d.renderOrder = 4;
      scene.add(d);
      this.dots.push(d);
      const f = new Mesh(flatGeo, flatMat);
      f.rotation.x = -Math.PI / 2;
      f.visible = false;
      f.renderOrder = 4;
      f.userData["flat"] = 1;
      scene.add(f);
      this.shadows.push(f);
      f.userData["shade"] = new Mesh(flatGeo, shadeMat);
      (f.userData["shade"] as Mesh).rotation.x = -Math.PI / 2;
      (f.userData["shade"] as Mesh).visible = false;
      scene.add(f.userData["shade"] as Mesh);
    }
    this.ring = new Mesh(new RingGeometry(0.1, 0.13, 32), new MeshBasicMaterial({ color: 0xf2c75c, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: DoubleSide }));
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.renderOrder = 4;
    scene.add(this.ring);
    if (host.software) liteMaterials(scene);
  }

  /** The canvas over the whole arena slot (the world box's offset in it), measured on a resize and now and then. */
  private fitCanvas(size: CanvasSize): { w: number; h: number; ox: number; oy: number } {
    const f = this.fit;
    const key = `${size.width}x${size.height}`;
    if (key === f.key && f.frames++ < 60) return f;
    f.key = key;
    f.frames = 0;
    f.w = size.width;
    f.h = size.height;
    f.ox = 0;
    f.oy = 0;
    const arena = this.canvas.parentElement;
    const slot = this.canvas.closest("[data-arena-slot]") as HTMLElement | null;
    if (arena && slot && !slot.hasAttribute("data-arena-rotate")) {
      const a = arena.getBoundingClientRect();
      const s = slot.getBoundingClientRect();
      if (a.width > 0 && s.width >= a.width && s.height >= a.height) {
        f.ox = Math.round(a.left - s.left);
        f.oy = Math.round(a.top - s.top);
        f.w = Math.round(s.width);
        f.h = Math.round(s.height);
      }
    }
    const st = this.canvas.style;
    const want = [`${-f.ox}px`, `${-f.oy}px`, `${f.w}px`, `${f.h}px`];
    if (st.left !== want[0] || st.top !== want[1] || st.width !== want[2] || st.height !== want[3]) {
      st.left = want[0]!;
      st.top = want[1]!;
      st.width = want[2]!;
      st.height = want[3]!;
      st.borderRadius = "0";
    }
    return f;
  }

  private ensureHole(s: MinigolfState): HoleParts {
    const h = mg5Hole(s);
    const key = `${h.holeId ?? 0}:${s.hole}:${s.level}`;
    if (this.hole && key === this.holeKey) return this.hole;
    if (this.hole) {
      this.host.scene.remove(this.hole.group);
      for (const o of this.hole.owned) o.dispose();
    }
    this.holeKey = key;
    this.hole = buildHole(h, this.mats, this.host.scene, this.glow, this.host.software, Math.min(s.hole, 4) + 1);
    if (this.host.software) liteMaterials(this.hole.group);
    // The sun just above the horizon behind the course (beyond the cup from the tee), its shadows over the hole.
    const tee = mg3dUnits(h.tee.x, h.tee.y);
    const cup = mg3dUnits(h.cup.x, h.cup.y);
    const fx = cup[0] - tee[0];
    const fz = cup[2] - tee[2];
    const fl = Math.hypot(fx, fz) || 1;
    const c = mg3dPoint(h.box.x + h.box.w / 2, h.box.y + h.box.h / 2);
    this.sun.target.position.set(c[0], 0, c[2]);
    this.sun.position.set(c[0] + (fx / fl) * 14 - (fz / fl) * 5, 6, c[2] + (fz / fl) * 14 + (fx / fl) * 5);
    this.sun.target.updateMatrixWorld();
    this.fill.target.position.set(c[0], 0, c[2]);
    this.fill.position.set(c[0] - (fx / fl) * 8 + (fz / fl) * 3, 11, c[2] - (fz / fl) * 8 - (fx / fl) * 3);
    this.fill.target.updateMatrixWorld();
    const half = Math.max(h.box.w, h.box.h) * M * 0.6 + 1.5;
    const sc = this.sun.shadow.camera;
    sc.left = -half;
    sc.right = half;
    sc.top = half;
    sc.bottom = -half;
    sc.near = 1;
    sc.far = 40;
    sc.updateProjectionMatrix();
    return this.hole;
  }

  draw(state: Readonly<MinigolfState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const s = state as MinigolfState;
    const f = this.fitCanvas(size);
    const k = size.width / MINIGOLF_W;
    const parts = this.ensureHole(s);
    const h = mg5Hole(s);
    const out = s.over ? mg5Outcome(s) : null;
    const endS = s.over && MG_PRESENT.endAt ? (nowMs - MG_PRESENT.endAt) / 1000 : 0;
    // The sails on the sim's tick.
    for (const mill of parts.mills) {
      const base = (mgMillAngle(mill.m, s.tick) / 65536) * Math.PI * 2;
      for (const arm of mill.hub.children) {
        const kk = arm.userData["k"] as number | undefined;
        if (kk === undefined) continue;
        const phi = base + (kk * Math.PI) / 2;
        if (mill.m.across) arm.rotation.set(0, 0, phi);
        else arm.rotation.set(-phi, Math.PI / 2, 0, "XYZ");
      }
    }
    // The flag waves (harder at a win).
    const pos = parts.flag.geometry.attributes["position"] as BufferAttribute;
    const amp = out?.win ? 0.07 : 0.035;
    const speed = out?.win ? 8 : 4;
    for (let i = 0; i < pos.count; i++) {
      const x = parts.flagBase[i * 3]!;
      const k = x / FLAG_W;
      pos.setZ(i, Math.sin(x * 11 - (nowMs / 1000) * speed) * amp * k);
      pos.setY(i, parts.flagBase[i * 3 + 1]! - k * k * 0.03);
    }
    pos.needsUpdate = true;

    // The ball.
    const holedNow = s.holed[Math.min(s.hole, 4)] === 1 && (s.phase === MG_PAUSE || s.over === 1);
    const lift = mg3dBallLift(s);
    let drop = 0;
    // The ball drops into the cup (the sim stops at the run's end, so the last hole's drop runs on the finish's clock);
    // it settles a little over half sunk, its top showing in the cup as the mockup's.
    if (holedNow) drop = smooth((s.over ? endS : (s.tick - s.holedTick) / 60) / 0.35) * MG3D_BALL_R * 1.3;
    const bp = mg3dUnits(s.x, s.y, MG3D_BALL_R + lift - drop);
    this.ball.position.set(bp[0], bp[1], bp[2]);
    const moved = Math.hypot(s.x - this.lastBall.x, s.y - this.lastBall.y) / 256;
    if (moved < 40) this.roll += (moved * M) / MG3D_BALL_R;
    this.lastBall = { x: s.x, y: s.y };
    this.ball.rotation.x = this.roll;
    const ballMat = this.ball.material as MeshStandardMaterial & { clearcoat?: number };
    const grey = out && !out.win ? smooth(endS / 0.6) : 0;
    ballMat.color.setRGB(1 - grey * (1 - 0x5d / 255), 1 - grey * (1 - 0x62 / 255), 1 - grey * (1 - 0x6c / 255));
    if ("roughness" in ballMat) ballMat.roughness = 0.35 + 0.55 * grey;
    if (ballMat.clearcoat !== undefined) ballMat.clearcoat = 0.8 * (1 - grey);
    this.halo.visible = !holedNow && grey < 0.5;
    this.halo.position.set(bp[0], 0.003, bp[2]);
    // The putter and the preview while aiming.
    const aiming = s.phase === MG_AIM && !s.over && mg5CardAge(s) < 0 && mg5StartShrink(s) >= 1;
    const fwd = mg3dViewDir(h, s.x, s.y);
    MG_PRESENT.forward = fwd;
    const aim = aiming ? MG_PRESENT.aim : null;
    const dir = aim ? { x: aim.dx, y: aim.dy } : fwd;
    this.putter.visible = aiming;
    this.wedge.visible = false;
    if (s.rev >= MINIGOLF_REV_CLUB) {
      // The club swings about its grip: back with the pull, down to the ball on the strike tick, through and away.
      const c = mg5CardAge(s) < 0 && mg5StartShrink(s) >= 1 ? golfClubPose(s, aim ? { ...aim } : { dx: fwd.x, dy: fwd.y, power: 0, chip: MG_PRESENT_TIP.chip }, MG_PRESENT_TIP.chip) : null;
      this.putter.visible = !!c && !c.chip;
      this.wedge.visible = !!c && c.chip;
      if (c) {
        const g = c.chip ? this.wedge : this.putter;
        const from = mg3dUnits(c.x, c.y);
        // The head's face (its half depth ahead of the group) sits `back` behind the ball's edge.
        const reach = MG3D_BALL_R + 0.025;
        const th = Math.asin(clamp((c.back * M) / CLUB_PIVOT, -0.95, 0.95));
        const d = reach + CLUB_PIVOT * Math.sin(th);
        g.position.set(from[0] - c.dx * d, CLUB_PIVOT * (1 - Math.cos(th)) + c.lift * (c.chip ? 0.12 : 0.05) + (1 - c.alpha) * 1.2, from[2] - c.dy * d);
        g.rotation.order = "YXZ";
        g.rotation.y = Math.atan2(c.dx, c.dy);
        g.rotation.x = th;
      }
    } else if (aiming) {
      const back = 0.12 + (aim && !aim.chip ? aim.power * 0.1 : 0);
      this.putter.position.set(bp[0] - dir.x * back, 0, bp[2] - dir.y * back);
      this.putter.rotation.y = Math.atan2(dir.x, dir.y);
    }
    const pv = aim ? mg5Preview(s, aim) : null;
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i]!;
      const fl = this.shadows[i]!;
      const sh = fl.userData["shade"] as Mesh;
      const p = pv?.pts[i];
      d.visible = false;
      fl.visible = false;
      sh.visible = false;
      if (!p) continue;
      const q = mg3dPoint(p.x, p.y);
      if (pv!.kind === "chip") {
        d.visible = true;
        d.position.set(q[0], MG3D_BALL_R + p.z * M, q[2]);
        sh.visible = true;
        sh.position.set(q[0], 0.003, q[2]);
      } else {
        fl.visible = true;
        fl.position.set(q[0], 0.004, q[2]);
      }
    }
    this.ring.visible = !!pv?.ring;
    if (pv?.ring) {
      const q = mg3dPoint(pv.ring.x, pv.ring.y);
      this.ring.position.set(q[0], 0.005, q[2]);
    }
    // The main view.
    // The aim camera keeps the ball clear above the tip and the switch on this canvas (the world box at f.oy, ×k).
    const cam = mg3dCamera(s, f.w, f.h, endS, { oy: f.oy, k });
    // The cloth turns to the camera (the gallery's win: the number read square on, never mirrored), about the pin.
    const v = cam.view;
    const eye = [0, 1, 2].map((j) => -(v[j * 4]! * v[12]! + v[j * 4 + 1]! * v[13]! + v[j * 4 + 2]! * v[14]!));
    parts.pin.rotation.y = Math.atan2(eye[0]! - parts.pin.position.x, eye[2]! - parts.pin.position.z);
    this.host.setCamera(cam);
    this.host.render(f.w, f.h, ratio);
    // Where the ball and the cup are on the HUD (world px of the view).
    const toView = (c: CameraMatrices, p: Vec3) => {
      const q = project(c, p);
      return { x: (q.x - f.ox) / k, y: (q.y - f.oy) / k };
    };
    MG_PRESENT.ballAt = toView(cam, [bp[0], bp[1] + MG3D_BALL_R, bp[2]]);
    const cupP = mg3dUnits(h.cup.x, h.cup.y, 0.4);
    MG_PRESENT.cupAt = toView(cam, cupP);
    MG_PRESENT.three = true;
    mg5Track(s, MG_PRESENT.ballAt, nowMs);
    // The plan: the same scene through the plan camera, into its box.
    const plan = mg5PlanRect(s, MG5_VIEW_H);
    if (plan) {
      let rx = f.ox + plan.rect.x * k;
      let ry = f.oy + plan.rect.y * k;
      let rw = plan.rect.w * k;
      let rh = plan.rect.h * k;
      if (plan.mode === "start") {
        // At the hole's start the plan fills the whole canvas, shrinking into the button.
        const t = mg5StartShrink(s);
        const b = MG5_MAP_BTN;
        const bx = f.ox + b.x * k;
        const by = f.oy + b.y * k;
        rx = bx * t;
        ry = by * t;
        rw = f.w + (b.w * k - f.w) * t;
        rh = f.h + (b.h * k - f.h) * t;
      }
      if (rw > 4 && rh > 4) {
        const r = this.host.renderer;
        this.putter.visible = false;
        this.wedge.visible = false;
        for (const d of this.dots) d.visible = false;
        for (const fl of this.shadows) {
          fl.visible = false;
          (fl.userData["shade"] as Mesh).visible = false;
        }
        this.ring.visible = false;
        const pc = mg3dPlanCamera(h, rw, rh);
        this.host.setCamera(pc);
        const y = f.h - ry - rh;
        r.setScissorTest(true);
        r.setScissor(rx, y, rw, rh);
        r.setViewport(rx, y, rw, rh);
        r.render(this.host.scene, this.host.camera);
        r.setScissorTest(false);
        r.setViewport(0, 0, f.w, f.h);
      }
    }
    for (const b of parts.bills) b.quaternion.copy(this.host.camera.quaternion);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<MinigolfState>, size: CanvasSize): void {
    const s = state as MinigolfState;
    const k = size.width / MINIGOLF_W;
    const now = performance.now();
    ctx.save();
    ctx.scale(k, k);
    const plan = mg5PlanRect(s, MG5_VIEW_H);
    if (plan && plan.mode !== "button" && plan.rect.w > 60) {
      // Stroke 1's line and the pulsing ring on the ball, through the plan camera (in the view's px).
      const r = plan.rect;
      const pc = mg3dPlanCamera(mg5Hole(s), r.w, r.h);
      if (plan.mode === "open") {
        ctx.save();
        ctx.beginPath();
        ctx.rect(r.x, r.y, r.w, r.h);
        ctx.clip();
      }
      if (plan.mode === "open")
        mg5PlanMarks(ctx, s, (x, y) => {
          const q = project(pc, mg3dPoint(x, y));
          return { x: r.x + q.x, y: r.y + q.y };
        }, now, 1);
      if (plan.mode === "open") ctx.restore();
    }
    drawMinigolfHudV5(ctx, s, now, MG5_VIEW_H, false);
    ctx.restore();
  }

  dispose(): void {
    if (this.hole) for (const o of this.hole.owned) o.dispose();
    for (const o of this.owned) o.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<MinigolfState> = {
  supports: (state) => state.rev >= 5,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (state.rev < 5) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new MinigolfView(host, canvas);
  },
};
