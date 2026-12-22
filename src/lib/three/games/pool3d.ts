/**
 * Cue Ball's 3D view (the signed redesign, gallery #715 round 3, Dec 2026; poolRev 6; display only, never read by the
 * sim or the server). Built procedurally after the gallery's three.js (docs/mockups/sports-gallery/src/cueScene.js and
 * cuePage.js on the gallery branch), over the real table the sim plays: a nine-foot table under three lamps in a dark
 * hall, worsted cloth with its weave as a faint bump, figured mahogany rails under a clear coat with a brass inlay and
 * pearl sights, leather pockets with brass caps on the corners, a patterned rug lit by a low warm spill, the far wall's
 * neon, and clear-coated numbered balls each with a soft contact shadow (the cue ball a soft halo).
 *
 * Every colliding piece stands on its collision bounds (pool3dLayout.ts, three-free, so three-pool-check projects the
 * same numbers): the cushions' noses on the sim's cushion segments and their ends on its jaws, the pockets' wells on its
 * pocket circles, every ball about the sim ball's centre, drawn 15 % bigger (the gallery's round 3; inside the 2 px
 * rule at the play camera).
 *
 * While aiming: the cue behind the cue ball (pulled back with the power), a thin line to the first ball it would hit
 * and nothing past it, ending in the ghost ball (Easy keeps its long preview: the object ball's line to its cushion),
 * the zone (a soft gold disc in a gold ring) and the gold ring round the zone's ball. The win: the last shot again
 * (poolV6.renderer.ts's record), the camera low behind the black's line, its gold path, the slow drop. The loss: the
 * balls left dim and matte, the rest a little. Over the world the stage's 2D canvas draws the signed HUD.
 *
 * The view's canvas covers the whole arena slot (the play area, full width), not only the world box, so the hall runs to
 * the screen's edges; the HUD and the pointer keep the world box's own px (POOL_PRESENT.toView / toSim).
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  BackSide,
  DoubleSide,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  Euler,
  RepeatWrapping,
  RingGeometry,
  Scene,
  Shape,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CanvasSize } from "@/lib/arcade/engine";
import {
  POOL_AIM,
  POOL_BLACK,
  POOL_CB,
  POOL_CL,
  POOL_CR,
  POOL_CT,
  POOL_CUE,
  POOL_CUSHIONS,
  POOL_JAWS,
  POOL_POCKETS,
  POOL_SET_SPOTS,
  POOL_W,
  POOL_ZONE_R,
  poolBallRFor,
  poolShownId,
  type PoolBall,
  type PoolState,
  POOL_REV_AGREED,
} from "@/lib/arcade/pool";
import { aimHit, poolCushionBounce, poolNextBallShown, poolObjectLine, poolZoneShown } from "@/lib/arcade/pool.renderer";
import { POOL_PRESENT, drawPoolHudV6, notePoolFrame, poolLeftToPot, poolLossDim, poolReplay, type PoolReplay } from "@/lib/arcade/poolV6.renderer";
import { createHost, type ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import { project, type CameraMatrices } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import {
  POOL3D_BALL_Y,
  POOL3D_CUSHION_D,
  POOL3D_CUSHION_H,
  POOL3D_DRAW,
  POOL3D_DRAW_R,
  POOL3D_M,
  POOL3D_RAIL_TOP,
  POOL3D_RAIL_W,
  pool3dBallR,
  pool3dDrawR,
  pool3dPlayCamera,
  pool3dPoint,
  pool3dReplayCamera,
  pool3dToWorld,
  pool3dUnits,
  type PoolFrame,
} from "./pool3dLayout";

const M = POOL3D_M;
const RD = POOL3D_DRAW_R;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const px = (u: number) => u / 256;
/** A potted ball's drop (ticks): into the mouth, then down. */
const DROP_TICKS = 18;

/** A seeded random stream (display only: the same grain and weave every time). */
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
  draw(c.getContext("2d")!, w, h);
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

/* ============================== Textures (the gallery's) ============================== */

const BALL_COLOURS: Record<number, string> = { 1: "#f2bd00", 2: "#1446b8", 3: "#d8262c", 4: "#5a2a8a", 5: "#f07a14", 6: "#0f7a3a", 7: "#7a1d1d", 8: "#111111" };
const colourOf = (n: number) => BALL_COLOURS[n > 8 ? n - 8 : n] ?? "#888888";

function ballTex(n: number): CanvasTexture {
  return canvasTex(512, 256, (g, w, h) => {
    const col = n === 0 ? "#f7f3e8" : colourOf(n);
    const stripe = n > 8;
    g.fillStyle = stripe || n === 0 ? "#f7f3e8" : col;
    g.fillRect(0, 0, w, h);
    if (stripe) {
      g.fillStyle = col;
      g.fillRect(0, h * 0.27, w, h * 0.46);
    }
    if (n === 0) {
      // A red dot so the cue ball's spin reads.
      g.fillStyle = "#d8262c";
      for (const u of [0.25, 0.75]) {
        g.beginPath();
        g.ellipse(u * w, h / 2, 9, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }
    for (const u of [0.25, 0.75]) {
      g.fillStyle = "#f7f3e8";
      g.beginPath();
      g.ellipse(u * w, h / 2, 34, 46, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#16140f";
      g.font = "800 50px Archivo, system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(n), u * w, h / 2 + 3);
    }
  });
}

/** Each ball rests with its number up and a little towards the player, turned a touch differently. */
function baseTurn(n: number): Quaternion {
  return new Quaternion().setFromEuler(new Euler(-1.15 + ((n * 37) % 10) / 30, ((n * 53) % 10) / 6, 0, "YXZ"));
}

/** Figured mahogany: a deep red-brown base, long wavy grain, a little flame figure and pores. */
function woodTex(): CanvasTexture {
  const r = rng(21);
  return canvasTex(1024, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#64240f");
    grd.addColorStop(0.5, "#4a1a0b");
    grd.addColorStop(1, "#2e0f06");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {
      const light = r() < 0.45;
      g.strokeStyle = light ? `rgba(196,98,48,${0.06 + r() * 0.16})` : `rgba(18,4,1,${0.1 + r() * 0.25})`;
      g.lineWidth = 0.6 + r() * (light ? 1.6 : 2.4);
      g.beginPath();
      const y = r() * h;
      const amp = 1 + r() * 4;
      const f = 0.004 + r() * 0.012;
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + i) * amp + Math.sin(x * f * 3.1 + i * 2) * amp * 0.3);
      g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const x = r() * w;
      const fl = g.createLinearGradient(x - 24, 0, x + 24, 0);
      fl.addColorStop(0, "rgba(255,160,90,0)");
      fl.addColorStop(0.5, `rgba(255,150,80,${0.04 + r() * 0.06})`);
      fl.addColorStop(1, "rgba(255,160,90,0)");
      g.fillStyle = fl;
      g.fillRect(x - 24, 0, 48, h);
    }
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(10,2,0,${0.15 + r() * 0.25})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1);
    }
  });
}

/** Worsted cloth: a fine weave, soft mottling and a few lighter fibres (also the faint bump the lamps catch). */
let clothCanvasCache: HTMLCanvasElement | null = null;
function clothCanvas(): HTMLCanvasElement {
  if (clothCanvasCache) return clothCanvasCache;
  const r = rng(8);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b5848";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    const x = r() * 256, y = r() * 256, rr = 16 + r() * 50;
    const m = g.createRadialGradient(x, y, 0, x, y, rr);
    const a = (r() - 0.5) * 0.08;
    m.addColorStop(0, a > 0 ? `rgba(160,230,200,${a})` : `rgba(0,20,12,${-a})`);
    m.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = m;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let y = 0; y < 256; y += 2) {
    g.fillStyle = `rgba(0,0,0,${0.07 + ((y / 2) % 2) * 0.05})`;
    g.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 2) {
    g.fillStyle = `rgba(255,255,255,${0.025 + ((x / 2) % 3 === 0 ? 0.03 : 0)})`;
    g.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 2600; i++) {
    const a = (r() - 0.5) * 0.22;
    g.fillStyle = a > 0 ? `rgba(200,255,230,${a})` : `rgba(0,0,0,${-a})`;
    g.fillRect(r() * 256, r() * 256, 1, 1 + r() * 2);
  }
  for (let i = 0; i < 36; i++) {
    g.strokeStyle = `rgba(190,240,215,${0.05 + r() * 0.08})`;
    g.lineWidth = 0.6;
    g.beginPath();
    const x = r() * 256, y = r() * 256;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8, x + (r() - 0.5) * 12, y + (r() - 0.5) * 12);
    g.stroke();
  }
  clothCanvasCache = c;
  return c;
}
function clothTex(rep: [number, number], srgb = true): CanvasTexture {
  const t = new CanvasTexture(clothCanvas());
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  return t;
}

/** A soft round shadow for under each ball (the contact shadow the lamps alone leave too faint). */
function shadowTex(): CanvasTexture {
  return canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(0,0,0,.85)");
    r.addColorStop(0.35, "rgba(0,0,0,.55)");
    r.addColorStop(0.7, "rgba(0,0,0,.15)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
}

/** The zone's soft gold fill (a disc fading to its ring). */
function zoneTex(): CanvasTexture {
  return canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(242,199,92,0.20)");
    r.addColorStop(0.8, "rgba(242,199,92,0.13)");
    r.addColorStop(1, "rgba(242,199,92,0.03)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
}

function rugTex(): CanvasTexture {
  const r = rng(5);
  return canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = "#4a1420";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#c9a14a";
    g.lineWidth = 5;
    g.strokeRect(11, 11, w - 22, h - 22);
    g.lineWidth = 1.5;
    g.strokeRect(23, 23, w - 46, h - 46);
    for (let y = 35; y < h - 35; y += 22)
      for (let x = 35; x < w - 35; x += 22) {
        g.fillStyle = (x + y) % 44 ? "rgba(201,161,74,.22)" : "rgba(20,40,60,.5)";
        g.beginPath();
        g.moveTo(x + 11, y);
        g.lineTo(x + 22, y + 11);
        g.lineTo(x + 11, y + 22);
        g.lineTo(x, y + 11);
        g.fill();
      }
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.25})`;
      g.fillRect(r() * w, r() * h, 1, 1);
    }
  });
}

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

function neonTex(): CanvasTexture {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.font = "italic 900 88px Archivo, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "#ff5c93";
    g.shadowBlur = 24;
    g.fillStyle = "#ffd0e2";
    g.fillText("8 BALL", w / 2, h / 2 + 4);
  });
}

/* ============================== The table ============================== */

/** A flat shape on the table (world px points) extruded up from the cloth to height h (m). */
function slab(points: readonly { x: number; y: number }[], h: number, mat: Material, y0 = 0): Mesh {
  const shape = new Shape();
  // Shape space: x = scene x, y = −scene z (the extrusion's +z becomes up once turned).
  points.forEach((p, i) => {
    const q = pool3dPoint(p.x, p.y);
    if (i === 0) shape.moveTo(q[0], -q[2]);
    else shape.lineTo(q[0], -q[2]);
  });
  shape.closePath();
  const geo = new ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, steps: 1 });
  // The bevel rounds the nose 0.8 px out from the sim's line (inside the 2 px rule).
  const mesh = new Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y0;
  return mesh;
}

/** The cushions: each the sim's cushion segment as its nose and its two jaws as its ends, back to the rail. */
function cushionShapes(): { x: number; y: number }[][] {
  const P = (u: number) => u / 256;
  const out: { x: number; y: number }[][] = [];
  const jaws = POOL_JAWS.map((j) => ({ ax: P(j.ax), ay: P(j.ay), bx: P(j.bx), by: P(j.by) }));
  for (const c of POOL_CUSHIONS) {
    const a = { x: P(c.ax), y: P(c.ay) };
    const b = { x: P(c.bx), y: P(c.by) };
    // The jaw starting at each end (the same start point).
    const ja = jaws.find((j) => Math.abs(j.ax - a.x) < 0.01 && Math.abs(j.ay - a.y) < 0.01);
    const jb = jaws.find((j) => Math.abs(j.ax - b.x) < 0.01 && Math.abs(j.ay - b.y) < 0.01);
    if (!ja || !jb) continue;
    out.push([a, b, { x: jb.bx, y: jb.by }, { x: ja.bx, y: ja.by }]);
  }
  return out;
}

interface Mats {
  cloth: MeshStandardMaterial;
  cushion: MeshStandardMaterial;
  rail: MeshPhysicalMaterial;
  apron: MeshPhysicalMaterial;
  inlay: MeshStandardMaterial;
  pearl: MeshStandardMaterial;
  leather: MeshStandardMaterial;
  brass: MeshStandardMaterial;
  well: MeshBasicMaterial;
}

function buildTable(scene: Scene, owned: { dispose(): void }[], software: boolean): Mats {
  const wood = woodTex();
  const clothMap = clothTex([5, 10]);
  const clothBump = clothTex([5, 10], false);
  const cushMap = clothTex([8, 1]);
  const cushBump = clothTex([8, 1], false);
  owned.push(wood, clothMap, clothBump, cushMap, cushBump);
  const mats: Mats = {
    cloth: new MeshStandardMaterial({ map: clothMap, bumpMap: clothBump, bumpScale: 0.6, roughness: 0.92 }),
    cushion: new MeshStandardMaterial({ map: cushMap, bumpMap: cushBump, bumpScale: 0.5, roughness: 0.9, color: 0xc0d0c8 }),
    rail: new MeshPhysicalMaterial({ map: wood, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
    apron: new MeshPhysicalMaterial({ map: wood, roughness: 0.45, clearcoat: 0.5 }),
    inlay: new MeshStandardMaterial({ color: 0xd8b25a, metalness: 0.95, roughness: 0.22 }),
    pearl: new MeshStandardMaterial({ color: 0xf6f1e4, roughness: 0.2, metalness: 0.25, emissive: 0x3a362c }),
    leather: new MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6 }),
    brass: new MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.95, roughness: 0.25 }),
    well: new MeshBasicMaterial({ color: 0x000000 }),
  };
  const table = new Group();
  // The bed: the cloth out under the cushions to the rails.
  const inner = { l: POOL_CL - POOL3D_CUSHION_D, r: POOL_CR + POOL3D_CUSHION_D, t: POOL_CT - POOL3D_CUSHION_D, b: POOL_CB + POOL3D_CUSHION_D };
  const bedW = (inner.r - inner.l) * M;
  const bedL = (inner.b - inner.t) * M;
  const bed = new Mesh(new PlaneGeometry(bedW, bedL), mats.cloth);
  bed.rotation.x = -Math.PI / 2;
  bed.receiveShadow = true;
  table.add(bed);
  // The cushions on the sim's segments and jaws.
  for (const pts of cushionShapes()) {
    const c = slab(pts, POOL3D_CUSHION_H, mats.cushion);
    c.castShadow = !software;
    c.receiveShadow = true;
    table.add(c);
  }
  // The rails (wood, clear-coated) round the cushions' backs, and the apron below.
  const RW = POOL3D_RAIL_W;
  const railH = 0.07;
  const halfW = bedW / 2;
  const halfL = bedL / 2;
  const railGeoSide = new RoundedBoxGeometry(RW, railH, bedL + RW * 2, 3, 0.022);
  const railGeoEnd = new RoundedBoxGeometry(bedW, railH, RW, 3, 0.022);
  for (const s of [-1, 1]) {
    const side = new Mesh(railGeoSide, mats.rail);
    side.position.set(s * (halfW + RW / 2), POOL3D_RAIL_TOP - railH / 2, 0);
    const end = new Mesh(railGeoEnd, mats.rail);
    end.position.set(0, POOL3D_RAIL_TOP - railH / 2, s * (halfL + RW / 2));
    for (const m of [side, end]) {
      m.castShadow = !software;
      m.receiveShadow = true;
      table.add(m);
    }
  }
  const apron = new Mesh(new BoxGeometry(bedW + RW * 2 + 0.06, 0.55, bedL + RW * 2 + 0.06), mats.apron);
  apron.position.y = POOL3D_RAIL_TOP - railH - 0.275;
  table.add(apron);
  // A thin brass inlay along each rail's inner edge, between the pockets.
  const iy = POOL3D_RAIL_TOP + 0.0015;
  const inset = 0.016;
  for (const s of [-1, 1]) {
    for (const zc of [-halfL / 2, halfL / 2]) {
      const l = new Mesh(new BoxGeometry(0.006, 0.002, halfL - 0.2), mats.inlay);
      l.position.set(s * (halfW + inset), iy, zc);
      table.add(l);
    }
    const e = new Mesh(new BoxGeometry(bedW - 0.24, 0.002, 0.006), mats.inlay);
    e.position.set(0, iy, s * (halfL + inset));
    table.add(e);
  }
  // Pearl sights (diamonds) on the rails' tops: three between each pair of pockets.
  const sight = new CircleGeometry(0.016, 4);
  const playW = (POOL_CR - POOL_CL) * M;
  const playL = (POOL_CB - POOL_CT) * M;
  for (let i = 1; i < 8; i++) {
    if (i === 4) continue;
    const z = -playL / 2 + (i * playL) / 8;
    for (const s of [-1, 1]) {
      const d = new Mesh(sight, mats.pearl);
      d.rotation.x = -Math.PI / 2;
      d.position.set(s * (halfW + RW / 2), POOL3D_RAIL_TOP + 0.002, z);
      table.add(d);
    }
  }
  for (let i = 1; i < 4; i++) {
    const x = -playW / 2 + (i * playW) / 4;
    for (const s of [-1, 1]) {
      const d = new Mesh(sight, mats.pearl);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, POOL3D_RAIL_TOP + 0.002, s * (halfL + RW / 2));
      table.add(d);
    }
  }
  // The pockets: black wells on the sim's pocket circles, down through the rail, leather lips, brass caps on corners.
  for (const p of POOL_POCKETS) {
    const r = px(p.r) * M;
    const q = pool3dPoint(px(p.x), px(p.y));
    const well = new Mesh(new CircleGeometry(r, 32), mats.well);
    well.rotation.x = -Math.PI / 2;
    well.position.set(q[0], 0.0012, q[2]);
    well.renderOrder = 1;
    const tube = new Mesh(new CylinderGeometry(r, r, POOL3D_RAIL_TOP + 0.004, 32, 1, true), new MeshBasicMaterial({ color: 0x000000, side: BackSide }));
    tube.position.set(q[0], (POOL3D_RAIL_TOP + 0.004) / 2, q[2]);
    // Over the rail (the pocket's outer half): the well's top and the leather lip; over the cloth it stays a hole.
    const ox = Math.sign(q[0]);
    const oz = p.corner ? Math.sign(q[2]) : 0;
    const top = new Mesh(new CircleGeometry(r, 32, Math.atan2(-oz, ox) - Math.PI / 2, Math.PI), mats.well);
    top.rotation.x = -Math.PI / 2;
    top.position.set(q[0], POOL3D_RAIL_TOP + 0.0008, q[2]);
    const lip = new Mesh(new TorusGeometry(r + 0.004, 0.012, 10, 32, Math.PI), mats.leather);
    lip.rotation.set(Math.PI / 2, 0, Math.atan2(oz, ox) - Math.PI / 2);
    lip.position.set(q[0], POOL3D_RAIL_TOP + 0.002, q[2]);
    table.add(well, tube, top, lip);
    if (p.corner) {
      const cap = new Mesh(new TorusGeometry(r + 0.03, 0.011, 8, 24, Math.PI / 2), mats.brass);
      cap.rotation.set(Math.PI / 2, 0, Math.atan2(oz, ox) - Math.PI / 4);
      cap.position.set(q[0], POOL3D_RAIL_TOP + 0.004, q[2]);
      table.add(cap);
    }
  }
  // The foot spot, faint.
  const spot = new Mesh(new CircleGeometry(0.008, 16), new MeshBasicMaterial({ color: 0xbfd8cc, transparent: true, opacity: 0.6 }));
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(0, 0.001, -playL / 4);
  table.add(spot);
  scene.add(table);
  return mats;
}

/** The hall: lamps over the table, the floor, the rug and its warm spill, a far wall with the neon. */
function buildHall(host: ThreeHost, owned: { dispose(): void }[]): void {
  const scene = host.scene;
  scene.background = new Color(0x07080b);
  scene.fog = new Fog(0x07080b, 5, 14);
  if (!host.software) {
    // A soft environment from the three lamps (reflections on the clear coats and the brass).
    const pmrem = new PMREMGenerator(host.renderer);
    const env = new Scene();
    env.background = new Color(0x0b0c10);
    const lampGeo = new PlaneGeometry(0.5, 0.3);
    const lampMat = new MeshBasicMaterial({ color: 0xfff1d0 });
    for (const x of [-0.6, 0, 0.6]) {
      const l = new Mesh(lampGeo, lampMat);
      l.position.set(x, 2, 0);
      l.lookAt(0, 0, 0);
      env.add(l);
    }
    const tex = pmrem.fromScene(env, 0.02).texture;
    lampGeo.dispose();
    lampMat.dispose();
    pmrem.dispose();
    scene.environment = tex;
    owned.push(tex);
  }
  scene.add(new HemisphereLight(0x6a6f88, 0x120c08, host.software ? 0.9 : 0.24));
  for (const z of [-0.75, 0, 0.75]) {
    const lamp = new SpotLight(0xffe9c8, host.software ? 9 : 15, 3.4, 0.66, 0.9, 1.3);
    lamp.position.set(0, 1.05, z);
    lamp.target.position.set(0, 0, z);
    lamp.castShadow = !host.software;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.0005;
    lamp.shadow.radius = 4;
    scene.add(lamp, lamp.target);
  }
  const floorT = noiseTex("#2a1a10", 0.22, 3, [10, 10]);
  owned.push(floorT);
  const floor = new Mesh(new PlaneGeometry(14, 14), new MeshStandardMaterial({ map: floorT, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.8;
  scene.add(floor);
  const rugT = rugTex();
  owned.push(rugT);
  const rug = new Mesh(new PlaneGeometry(3.4, 5.0), new MeshStandardMaterial({ map: rugT, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = -0.795;
  scene.add(rug);
  for (const z of [-2.0, 2.0]) {
    const spill = new PointLight(0xffd2a0, 2.2, 3.5, 1.6);
    spill.position.set(0, -0.25, z);
    scene.add(spill);
  }
  const wallT = noiseTex("#1c2a22", 0.2, 12, [4, 2]);
  owned.push(wallT);
  const wall = new Mesh(new PlaneGeometry(10, 4), new MeshStandardMaterial({ map: wallT, roughness: 0.9 }));
  wall.position.set(0, 0.8, -3.2);
  scene.add(wall);
  const neonT = neonTex();
  owned.push(neonT);
  const sign = new Mesh(new PlaneGeometry(1.4, 0.35), new MeshBasicMaterial({ map: neonT, blending: AdditiveBlending, transparent: true }));
  sign.position.set(-0.8, 1.2, -3.15);
  scene.add(sign);
  const glow = new PointLight(0xff5c93, 1.5, 4, 2);
  glow.position.set(-0.8, 1.2, -2.8);
  scene.add(glow);
}

/** The cue: maple shaft, ebony butt with a gold ring, a blue tip (its tip at the group's origin, along +z). */
function buildCue(software: boolean): Group {
  const g = new Group();
  const len = 1.45;
  const seg = software ? 10 : 20;
  const shaft = new Mesh(new CylinderGeometry(0.0065, 0.009, len * 0.55, seg), new MeshPhysicalMaterial({ color: 0xe8cf9c, roughness: 0.3, clearcoat: 0.7 }));
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = (len * 0.55) / 2;
  const butt = new Mesh(new CylinderGeometry(0.009, 0.014, len * 0.45, seg), new MeshPhysicalMaterial({ color: 0x14100c, roughness: 0.25, clearcoat: 1 }));
  butt.rotation.x = Math.PI / 2;
  butt.position.z = len * 0.55 + (len * 0.45) / 2;
  const ring = new Mesh(new CylinderGeometry(0.0095, 0.0095, 0.02, seg), new MeshStandardMaterial({ color: 0xd2ac5e, metalness: 0.9, roughness: 0.25 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.z = len * 0.55;
  const tip = new Mesh(new CylinderGeometry(0.0065, 0.0065, 0.012, seg), new MeshStandardMaterial({ color: 0x2a64b8, roughness: 0.8 }));
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.006;
  for (const m of [shaft, butt, ring, tip]) m.castShadow = !software;
  g.add(shaft, butt, ring, tip);
  return g;
}

/* ============================== The view ============================== */

interface BallMesh {
  mesh: Mesh;
  shadow: Mesh;
  shown: number;
  last: { x: number; y: number } | null;
}

class PoolView implements ThreeView<PoolState> {
  private readonly owned: { dispose(): void }[] = [];
  private readonly balls = new Map<number, BallMesh>();
  private readonly ballTex = new Map<number, Texture>();
  private readonly ballGeo: SphereGeometry;
  private readonly shadowT: Texture;
  private readonly halo: Mesh;
  private readonly cue: Group;
  private readonly aimLine: Mesh;
  private readonly objLine: Mesh;
  private readonly ghost: Mesh;
  private readonly zone: Mesh;
  private readonly zoneRing: Mesh;
  private readonly zoneBall: Mesh;
  private readonly dots: Mesh[] = [];
  private readonly dotWhite: MeshBasicMaterial;
  private readonly dotGold: MeshBasicMaterial;
  private fit = { w: 0, h: 0, ox: 0, oy: 0, key: "", frames: 0 };
  private seed = -1;
  private cam: CameraMatrices | null = null;
  private play: CameraMatrices | null = null;
  private k = 1;
  /**
   * The state's ball (poolRev 7's bigger, poolRev 6's as before): its centre's height over the cloth (m), its drawn
   * radius and the meshes' scale over RD (the geometry is built at poolRev 6's drawn ball).
   */
  private ballY = POOL3D_BALL_Y;
  private rd = RD;
  private big = 1;

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement) {
    const scene = host.scene;
    const soft = host.software;
    buildHall(host, this.owned);
    buildTable(scene, this.owned, soft);
    this.ballGeo = new SphereGeometry(RD, soft ? 24 : 48, soft ? 16 : 32);
    this.shadowT = shadowTex();
    this.owned.push(this.shadowT);
    // A soft halo under the cue ball so it reads at a glance.
    this.halo = new Mesh(new RingGeometry(RD * 1.2, RD * 2.0, 40), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }));
    this.halo.rotation.x = -Math.PI / 2;
    scene.add(this.halo);
    this.cue = buildCue(soft);
    scene.add(this.cue);
    // The aim line (a thin ribbon on the cloth to the first ball only) and the ghost ball's ring.
    const ribbon = new PlaneGeometry(0.007, 1);
    ribbon.translate(0, 0.5, 0);
    this.aimLine = new Mesh(ribbon, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
    this.aimLine.renderOrder = 3;
    scene.add(this.aimLine);
    this.objLine = new Mesh(ribbon, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }));
    this.objLine.renderOrder = 3;
    scene.add(this.objLine);
    this.ghost = new Mesh(new RingGeometry(RD * 0.9, RD, 40), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
    this.ghost.rotation.x = -Math.PI / 2;
    this.ghost.renderOrder = 3;
    scene.add(this.ghost);
    // The zone: a soft gold disc in a gold ring at exactly the rule's radius, and a gold ring round its ball.
    const zr = POOL_ZONE_R * M;
    const zt = zoneTex();
    this.owned.push(zt);
    this.zone = new Mesh(new CircleGeometry(zr, 48), new MeshBasicMaterial({ map: zt, transparent: true, depthWrite: false, toneMapped: false }));
    this.zone.rotation.x = -Math.PI / 2;
    this.zone.renderOrder = 2;
    this.zoneRing = new Mesh(new RingGeometry(zr - 1.6 * M, zr, 64), new MeshBasicMaterial({ color: 0xf2c75c, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, side: DoubleSide }));
    this.zoneRing.rotation.x = -Math.PI / 2;
    this.zoneRing.renderOrder = 2;
    this.zoneBall = new Mesh(new RingGeometry(RD + 1.6 * M, RD + 3 * M, 40), new MeshBasicMaterial({ color: 0xf2c75c, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    this.zoneBall.rotation.x = -Math.PI / 2;
    this.zoneBall.renderOrder = 2;
    scene.add(this.zone, this.zoneRing, this.zoneBall);
    // The replay's paths: small dots on the cloth (the cue ball's faint, the black's gold).
    const dotGeo = new CircleGeometry(0.0055, 12);
    this.dotWhite = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
    this.dotGold = new MeshBasicMaterial({ color: 0xf2c75c, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 160; i++) {
      const d = new Mesh(dotGeo, this.dotWhite);
      d.rotation.x = -Math.PI / 2;
      d.visible = false;
      d.renderOrder = 3;
      scene.add(d);
      this.dots.push(d);
    }
    if (soft) liteMaterials(scene);
  }

  /** The ball mesh for a sim id (made on first use), its face the shown number for the player's set. */
  private ball(id: number, set: number): BallMesh {
    const shown = poolShownId(id, set);
    let b = this.balls.get(id);
    if (b && b.shown === shown) return b;
    let tex = this.ballTex.get(shown);
    if (!tex) {
      tex = ballTex(shown);
      this.ballTex.set(shown, tex);
      this.owned.push(tex);
    }
    if (b) {
      this.host.scene.remove(b.mesh, b.shadow);
      (b.mesh.material as Material).dispose();
    }
    const mat = new MeshPhysicalMaterial({ map: tex, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0 });
    const mesh = new Mesh(this.ballGeo, mat);
    mesh.castShadow = !this.host.software;
    mesh.quaternion.copy(baseTurn(shown));
    const shadow = new Mesh(new PlaneGeometry(RD * 3.2, RD * 3.2), new MeshBasicMaterial({ map: this.shadowT, transparent: true, opacity: 0.7, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.renderOrder = 1;
    this.host.scene.add(mesh, shadow);
    if (this.host.software) liteMaterials(mesh);
    b = { mesh, shadow, shown, last: null };
    this.balls.set(id, b);
    return b;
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

  /** Where the table meets the screen: the HUD's top row above (world px 40 under the world box's top), the foot below. */
  private frame(f: { w: number; h: number; ox: number; oy: number }, k: number): PoolFrame {
    return { w: f.w, h: f.h, top: Math.round(f.oy + 40 * k), side: 2, bottom: 4 };
  }

  private placeBall(b: PoolBall, bm: BallMesh, tick: number, dim: number, mine: boolean): void {
    let x = px(b.x);
    let y = px(b.y);
    let h = this.ballY;
    let shown = !b.down;
    if (b.down) {
      // The drop: into the pocket's mouth, then down out of sight.
      const age = b.downAt !== undefined ? tick - b.downAt : DROP_TICKS;
      if (age >= 0 && age < DROP_TICKS) {
        let best = POOL_POCKETS[0]!;
        for (const q of POOL_POCKETS) if (Math.hypot(q.x - b.x, q.y - b.y) < Math.hypot(best.x - b.x, best.y - b.y)) best = q;
        const a = clamp01(age / (DROP_TICKS / 1.8));
        x += (px(best.x) - x) * a;
        y += (px(best.y) - y) * a;
        h -= clamp01((age - DROP_TICKS / 2.2) / (DROP_TICKS / 2)) * this.rd * 3;
        shown = true;
      }
    }
    bm.mesh.visible = shown;
    bm.shadow.visible = shown && h > 0;
    if (!shown) {
      bm.last = null;
      return;
    }
    const p = pool3dPoint(x, y, h);
    // The roll (display only): turn by the distance moved since the last frame.
    if (bm.last) {
      const dx = (x - bm.last.x) * M;
      const dz = (y - bm.last.y) * M;
      const d = Math.hypot(dx, dz);
      if (d > 1e-6 && d < 0.3) {
        const axis = new Vector3(dz, 0, -dx).normalize();
        bm.mesh.quaternion.premultiply(new Quaternion().setFromAxisAngle(axis, d / this.rd));
      }
    }
    bm.last = { x, y };
    bm.mesh.position.set(p[0], p[1], p[2]);
    bm.shadow.position.set(p[0] + 0.006, 0.0015, p[2] + 0.004);
    (bm.shadow.material as MeshBasicMaterial).opacity = 0.7 * clamp01(h / this.ballY);
    // The loss: the balls left dim and matte, the rest of the table's balls a little.
    const mat = bm.mesh.material as MeshPhysicalMaterial;
    const k = dim * (mine ? 0.72 : 0.35);
    mat.color.setScalar(1 - k);
    if ("clearcoat" in mat && typeof mat.clearcoat === "number") mat.clearcoat = 1 - (mine ? 0.9 : 0.3) * dim;
    if ("roughness" in mat) mat.roughness = 0.12 + (mine ? 0.6 : 0.2) * dim;
  }

  draw(state: Readonly<PoolState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const s = state as PoolState;
    if (s.seed !== this.seed) {
      this.seed = s.seed;
      for (const b of this.balls.values()) b.last = null;
    }
    notePoolFrame(s, nowMs);
    // The state's ball: poolRev 7's bigger (pool3dBallR), poolRev 6's as before.
    this.ballY = pool3dBallR(s.rev);
    this.rd = pool3dDrawR(s.rev);
    this.big = this.rd / RD;
    const R = poolBallRFor(s.rev);
    const f = this.fitCanvas(size);
    const k = size.width / POOL_W;
    this.k = k;
    const frame = this.frame(f, k);
    const play = pool3dPlayCamera(frame);
    this.play = play;
    const replay = poolReplay(s, nowMs);
    const set = s.set ?? POOL_SET_SPOTS;
    const balls = replay ? replay.balls : s.balls;
    const tick = replay ? replay.tick : s.tick;
    const dim = replay ? 0 : poolLossDim(s, nowMs);
    // The replay's camera comes close: there the balls are drawn at the sim's own size, so the bounds rule holds in every
    // view (at the play camera the 15 % extra is inside 2 px; close in it would not be).
    const scale = (replay ? 1 / POOL3D_DRAW : 1) * this.big;
    for (const b of balls) {
      const bm = this.ball(b.id, set);
      bm.mesh.scale.setScalar(scale);
      bm.shadow.scale.setScalar(scale);
      this.placeBall(b, bm, tick, dim, dim > 0 && poolLeftToPot(s, b.id));
    }
    const cueB = balls.find((b) => b.id === POOL_CUE && !b.down) ?? null;
    const cp = cueB ? pool3dUnits(cueB.x, cueB.y, this.ballY) : null;
    this.halo.visible = !!cp && !replay;
    this.halo.scale.setScalar(this.big);
    this.ghost.scale.setScalar(this.big);
    this.zoneBall.scale.setScalar(this.big);
    if (cp) this.halo.position.set(cp[0], 0.002, cp[2]);
    // The cue, the aim line and the ghost ball while aiming; the cue at the strike in the replay.
    // The stage's aim (it notes the state too: its controls read the state the view drew).
    const asked = POOL_PRESENT.aimFor ? POOL_PRESENT.aimFor(s) : POOL_PRESENT.aim;
    const aiming = s.phase === POOL_AIM && !s.over && !!cp;
    const aim = aiming ? asked : null;
    let dir: { x: number; y: number } | null = null;
    let pull = 0;
    if (aim) {
      const l = Math.hypot(aim.dx, aim.dy) || 1;
      dir = { x: aim.dx / l, y: aim.dy / l };
      pull = 0.02 + aim.power * 0.1;
    } else if (replay?.stage === "strike") {
      dir = replay.dir;
      pull = 0.02 + replay.pull * 0.1;
    }
    this.cue.visible = !!dir && !!cp;
    if (dir && cp) {
      const back = this.rd + 0.012 + pull;
      this.cue.position.set(cp[0] - dir.x * back, cp[1] + 0.01, cp[2] - dir.y * back);
      this.cue.lookAt(cp[0] - dir.x * 2, this.ballY + 0.18, cp[2] - dir.y * 2);
    }
    this.aimLine.visible = false;
    this.objLine.visible = false;
    this.ghost.visible = false;
    if (aim && dir && cueB) {
      const cx = px(cueB.x);
      const cy = px(cueB.y);
      const rd = this.rd;
      const hit = aimHit(s.balls, cx, cy, dir.x, dir.y, R);
      const len = Math.hypot(hit.x - cx, hit.y - cy) * M - rd;
      if (len > 0.005) {
        const a = pool3dPoint(cx + dir.x * (rd / M + 1), cy + dir.y * (rd / M + 1), 0.003);
        this.aimLine.visible = true;
        this.aimLine.position.set(a[0], a[1], a[2]);
        this.aimLine.rotation.set(-Math.PI / 2, 0, Math.atan2(-dir.x, -dir.y));
        this.aimLine.scale.set(1, Math.max(0.001, len - rd - M), 1);
      }
      const g = pool3dPoint(hit.x, hit.y, 0.003);
      this.ghost.visible = true;
      this.ghost.position.set(g[0], g[1], g[2]);
      // The object ball's line: Easy's runs on to the cushion it heads for; poolRev 8's Normal and Hard draw the 2D view's
      // shorter ones (pool.renderer.ts drawAim); poolRev 6 and 7 show it on Easy alone.
      const preview = aim.preview ?? "normal";
      if ((preview === "long" || (preview !== "ghost" && s.rev >= POOL_REV_AGREED)) && hit.ball) {
        const bx = px(hit.ball.x);
        const by = px(hit.ball.y);
        const nx = (bx - hit.x) / (2 * R);
        const ny = (by - hit.y) / (2 * R);
        const full = poolCushionBounce(bx, by, nx, ny, R).d;
        const d = preview === "long" ? full : Math.min(full, poolObjectLine(aim.power, preview));
        const o = pool3dPoint(bx + nx * (rd / M), by + ny * (rd / M), 0.003);
        this.objLine.visible = d > rd / M;
        this.objLine.position.set(o[0], o[1], o[2]);
        this.objLine.rotation.set(-Math.PI / 2, 0, Math.atan2(-nx, -ny));
        this.objLine.scale.set(1, Math.max(0.001, (d - rd / M) * M), 1);
      }
    }
    // The zone, while aiming and while the shot rolls.
    const zone = !s.over && !replay ? poolZoneShown(s) : null;
    this.zone.visible = this.zoneRing.visible = !!zone;
    this.zoneBall.visible = false;
    if (zone) {
      const z = pool3dUnits(zone.x, zone.y, 0.0022);
      this.zone.position.set(z[0], z[1], z[2]);
      this.zoneRing.position.set(z[0], z[1] + 0.0002, z[2]);
      const age = (s.positions ?? 0) > 0 ? s.tick - (s.posTick ?? 0) : -1;
      (this.zoneRing.material as MeshBasicMaterial).opacity = age >= 0 && age < 40 ? 1 : 0.75;
      const zb = s.balls.find((b) => b.id === zone.ball && !b.down);
      if (zb) {
        const q = pool3dUnits(zb.x, zb.y, 0.0024);
        this.zoneBall.visible = true;
        this.zoneBall.position.set(q[0], q[1], q[2]);
      }
    }
    // poolRev 8: the ball a position was just left on, ringed for a moment.
    const next = replay ? null : poolNextBallShown(s);
    if (next) {
      const q = pool3dUnits(next.x, next.y, 0.0024);
      this.zoneBall.visible = true;
      this.zoneBall.position.set(q[0], q[1], q[2]);
    }
    // The replay's paths and camera.
    let n = 0;
    let cam = play;
    if (replay) {
      n = this.paths(replay);
      cam = this.replayCamera(frame, replay);
    }
    for (let i = n; i < this.dots.length; i++) this.dots[i]!.visible = false;
    this.cam = cam;
    this.host.setCamera(cam);
    this.host.render(f.w, f.h, ratio);
    // The HUD's mapping (world px of the table ↔ the world box's px) through the camera drawn, and the finger's back
    // through the play camera.
    const view = (c: CameraMatrices, x: number, y: number) => {
      const q = project(c, pool3dPoint(x, y, this.ballY));
      return { x: (q.x - f.ox) / k, y: (q.y - f.oy) / k };
    };
    POOL_PRESENT.toView = (x, y) => view(this.cam ?? play, x, y);
    POOL_PRESENT.toSim = (x, y) => (this.play ? pool3dToWorld(this.play, f.ox + x * k, f.oy + y * k, this.ballY) : null);
    POOL_PRESENT.three = true;
  }

  /** The replay's dots: the cue ball's path to the contact (faint white), the black's (gold). Returns the dots used. */
  private paths(r: PoolReplay): number {
    let n = 0;
    const fade = r.stage === "after" ? 1 - clamp01((r.afterMs - 1600) / 600) : 1;
    const put = (pts: readonly { x: number; y: number }[], mat: MeshBasicMaterial) => {
      for (const p of pts) {
        if (n >= this.dots.length) return;
        const d = this.dots[n++]!;
        const q = pool3dPoint(p.x, p.y, 0.0026);
        d.material = mat;
        d.visible = fade > 0.02;
        d.position.set(q[0], q[1], q[2]);
      }
    };
    this.dotWhite.opacity = 0.4 * fade;
    this.dotGold.opacity = 0.95 * fade;
    if (r.stage !== "strike") put(r.cuePath, this.dotWhite);
    put(r.lastPath, this.dotGold);
    return n;
  }

  /**
   * The win's camera: the play view at the strike and the roll to the contact, then (in the hold at the contact) low
   * behind the black's line, pushing in through the slow-motion drop.
   */
  private replayCamera(frame: PoolFrame, r: PoolReplay): CameraMatrices {
    const move = clamp01((r.t - r.rollEnd - 100) / Math.max(1, r.slowStart - r.rollEnd - 150));
    const slow = Math.max(1, r.slowEnd - r.slowStart);
    const push = clamp01((r.t - r.slowStart) / (slow + 600));
    return pool3dReplayCamera(frame, r.cueFrom, r.lastFrom, r.pocket, move, push);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<PoolState>, size: CanvasSize): void {
    const s = state as PoolState;
    const k = size.width / POOL_W;
    ctx.save();
    ctx.scale(k, k);
    drawPoolHudV6(ctx, s, performance.now());
    ctx.restore();
  }

  dispose(): void {
    POOL_PRESENT.three = false;
    POOL_PRESENT.toView = null;
    POOL_PRESENT.toSim = null;
    for (const o of this.owned) o.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<PoolState> = {
  supports: (state) => state.rev >= 6,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (state.rev < 6) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new PoolView(host, canvas);
  },
};

/** For three-pool-check: which ids the view draws for a state's balls (every ball up, and the black). */
export const POOL3D_IDS = [POOL_CUE, 1, 2, 3, 4, 5, 6, 7, POOL_BLACK, 9, 10, 11, 12, 13, 14, 15] as const;
