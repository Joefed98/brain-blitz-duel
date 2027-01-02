/**
 * Crazy Golf's 3D view (the signed look of December 2026: the pier at dusk; golfRev 5 on; display only, never read by
 * the sim or the server). The hole the sim plays, dressed as the signed mockup's: mown turf cut round its water, sand and
 * cup, a cream kerb with a brass line, the striped windmill whose sails sweep its doorway on the sim's tick, the turf
 * loop, spring, soft and steering pads, striped towers, the navy flag. The pier round it, the clubs, the power ring and
 * the lights are minigolf3dPier.ts, ported from the mockup's own source.
 *
 * Every colliding piece stands on its collision bounds (minigolf3dLayout.ts, three-free, so three-minigolf-check projects
 * the same numbers): the ball at the sim's radius, the kerb's inner face on the fairway's edge, the walls on their
 * segments, the buildings on their boxes, towers, boulders and planters on their circles, the pads on theirs.
 *
 * What you read is in the picture: the strokes left to par are the lamps on the club's head, the holes finished the
 * lanterns over the far end, the hole's number its flag, the power a ring round the ball. Nothing is written over it.
 *
 * A hole opens with the sweep (mg5Sweep: a second over the hole, 0.6 s down behind the ball; the first one is longer over
 * the hole, the Captain making his stroke at the tee: minigolf3dCaptain.ts), the club strikes on the
 * sim's own tick, the camera runs behind the ball, and the finish plays in the camera the last stroke ended in. The map
 * button looks at the same scene from above the tee. The canvas fills the play area to the screen's foot (the stage's
 * view3dFill); the pointer keeps the world box's own px.
 */
import { noteMinigolfHud } from "@/lib/arcade/minigolf.renderer";
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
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
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Vector2,
  Vector3,
  Euler,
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
  MINIGOLF_HOLES,
  MINIGOLF_REV_CLUB,
  MINIGOLF_W,
  mgInSandV3,
  mgInWaterV3,
  mgMillAngle,
  minigolfRunTicksFor,
  type MgHole,
  type MinigolfState,
} from "@/lib/arcade/minigolf";
import { golfClubPose } from "@/lib/arcade/golfClub";
import { pierOutline } from "@/lib/arcade/minigolfPier.renderer";
import { V3_SAIL_W } from "@/lib/arcade/minigolfHolesV3";
import { MG_PRESENT, MG_PRESENT_TIP, MG5_FOOT_CSS, MG5_SIGN_CSS, mg5Aim, mg5Finish, mg5Hole, mg5Preview, mg5Sweep, mg5Track } from "@/lib/arcade/minigolfV5.renderer";
import { createHost, type ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import type { GameLook } from "@/lib/arcade/skins/look";
import { cameraMatrices, project, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import {
  Batch,
  buildPier,
  bulbString,
  Club,
  CLUB_FACE,
  contact,
  drawn,
  duskEnvironment,
  Dusk,
  glows,
  Lanterns,
  lampPost,
  lerp,
  paints,
  pierCanvases,
  Pile,
  plush,
  PowerRing,
  Ribbon,
  Ripple,
  rng,
  roomEnvironment,
  smooth,
  textureOf,
  clamp,
  type Glow,
  type Owned,
  type Paints,
  type PierCanvases,
  type V3,
} from "./minigolf3dPier";
import { CAPTAIN_3D_URL } from "@/lib/three/captain3d.data";
import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
import { loadProps } from "@/lib/three/loader";
import { SweepCaptain } from "./minigolf3dCaptain";
import { WornBall } from "./skins3dWorn";
import { hasBallSkin3d, SkinnedBall } from "./skins3d";
import { MG3D_BALL_R, MG3D_FENCE_T, MG3D_M, MG3D_PIN_H, mg3dBallLift, mg3dMixPose, mg3dPlanPose, mg3dPoint, mg3dPose, mg3dStand, mg3dSweepPose, mg3dUnits, mg3dViewDir, mg3dWalls } from "./minigolf3dLayout";

const M = MG3D_M;
/** The height the club swings about (m), where the hands hold it. */
const CLUB_PIVOT = 0.8;
/** The mockup's far kerb (m down its own frame): the pier is stood so the hole's far end lies on it. */
const FAR_KERB = 9.1;
/** The aim line's least reach from the ball (m). */
const LINE_LEAST = 1.05;

/* ============================== The hole's shapes, from the sim's own tests ============================== */

type Pt = [number, number];
/** The outlines (world px) where a field crosses a half: marching squares, chained into closed loops. */
function contours(f: Float32Array, w: number, h: number, x0: number, y0: number): Pt[][] {
  const next = new Map<number, number>();
  const at = new Map<number, Pt>();
  // An edge's key: the lower node's index, doubled, plus one for the edge running down.
  const cut = (x: number, y: number, down: boolean): number => {
    const i = y * w + x;
    const key = i * 2 + (down ? 1 : 0);
    if (!at.has(key)) {
      const a = f[i]!;
      const b = f[down ? i + w : i + 1]!;
      const t = (0.5 - a) / (b - a || 1);
      at.set(key, [x0 + x + (down ? 0 : t), y0 + y + (down ? t : 0)]);
    }
    return key;
  };
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x;
      const code = (f[i]! > 0.5 ? 1 : 0) | (f[i + 1]! > 0.5 ? 2 : 0) | (f[i + w + 1]! > 0.5 ? 4 : 0) | (f[i + w]! > 0.5 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const T = () => cut(x, y, false);
      const R = () => cut(x + 1, y, true);
      const B = () => cut(x, y + 1, false);
      const L = () => cut(x, y, true);
      // Directed so the filled side is always on the same hand.
      const pairs: [number, number][] =
        code === 1 ? [[L(), T()]] : code === 2 ? [[T(), R()]] : code === 3 ? [[L(), R()]] : code === 4 ? [[R(), B()]] : code === 5 ? [[L(), T()], [R(), B()]] : code === 6 ? [[T(), B()]] : code === 7 ? [[L(), B()]] : code === 8 ? [[B(), L()]] : code === 9 ? [[B(), T()]] : code === 10 ? [[T(), R()], [B(), L()]] : code === 11 ? [[B(), R()]] : code === 12 ? [[R(), L()]] : code === 13 ? [[R(), T()]] : [[T(), L()]];
      for (const [a, b] of pairs) next.set(a, b);
    }
  const loops: Pt[][] = [];
  while (next.size) {
    const [start] = next.keys();
    const loop: Pt[] = [];
    let k: number | undefined = start;
    while (k !== undefined && next.has(k)) {
      loop.push(at.get(k)!);
      const n: number = next.get(k)!;
      next.delete(k);
      k = n;
    }
    if (loop.length > 12) loops.push(loop);
  }
  return loops;
}
/** A loop thinned to every point that bends it by more than a third of a px. */
function thin(loop: Pt[]): Pt[] {
  const out: Pt[] = [];
  const keep = (a: number, b: number) => {
    const [ax, ay] = loop[a]!;
    const [bx, by] = loop[b % loop.length]!;
    const l = Math.hypot(bx - ax, by - ay) || 1;
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = loop[i]!;
      const d = Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l;
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    if (worst > 0.33) {
      keep(a, at);
      keep(at, b);
    } else out.push([ax, ay]);
  };
  const half = loop.length >> 1;
  keep(0, half);
  keep(half, loop.length);
  return out;
}
const turnOf = (l: readonly Pt[]) => l.reduce((a, [x, y], i) => a + x * l[(i + 1) % l.length]![1] - l[(i + 1) % l.length]![0] * y, 0);
/** Loops as shapes with their islands cut out, in metres on a plane laid flat afterwards. */
function shapesOf(loops: Pt[][]): Shape[] {
  if (!loops.length) return [];
  const v = (l: Pt[]) => l.map(([x, y]) => new Vector2(x * M, -y * M));
  const inside = (l: Pt[], [x, y]: Pt) => {
    let r = false;
    for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      const [xi, yi] = l[i]!;
      const [xj, yj] = l[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
    }
    return r;
  };
  const big = loops.reduce((a, l) => (Math.abs(turnOf(l)) > Math.abs(turnOf(a)) ? l : a));
  const way = Math.sign(turnOf(big));
  const outer = loops.filter((l) => Math.sign(turnOf(l)) === way).map((l) => ({ l, face: new Shape(v(l)) }));
  for (const l of loops) if (Math.sign(turnOf(l)) !== way) outer.find((o) => inside(o.l, l[0]!))?.face.holes.push(new Path(v(l)));
  return outer.map((o) => o.face);
}

interface Ground {
  /** The turf: white, black where it is cut away (water, sand, the cup), grey where it is turf without a pile. */
  mask: Texture;
  /** The shading and marks laid on the turf. */
  marks: Texture;
  x: number;
  y: number;
  w: number;
  h: number;
  water: Pt[][];
  sand: Pt[][];
  /** Whether a world px is on the fairway, clear of its kerb. */
  open: (x: number, y: number) => boolean;
}

/** What lies on the hole's ground, from the sim's own tests at every world px. */
function groundOf(h: MgHole, owned: Owned): Ground {
  const x0 = Math.floor(h.box.x) - 8;
  const y0 = Math.floor(h.box.y) - 8;
  const w = Math.ceil(h.box.w) + 16;
  const hh = Math.ceil(h.box.h) + 16;
  const poly = pierOutline(h).flat();
  const trace = (g: CanvasRenderingContext2D) => {
    g.beginPath();
    for (let i = 0; i < poly.length; i += 2) (i === 0 ? g.moveTo : g.lineTo).call(g, poly[i]!, poly[i + 1]!);
    g.closePath();
  };
  // The fairway, run 3 px under the kerb.
  const area = document.createElement("canvas");
  area.width = w;
  area.height = hh;
  const ag = area.getContext("2d", { willReadFrequently: true })!;
  ag.translate(-x0, -y0);
  ag.fillStyle = ag.strokeStyle = "#fff";
  ag.lineWidth = 6;
  ag.lineJoin = "round";
  trace(ag);
  ag.fill();
  ag.stroke();
  const on = ag.getImageData(0, 0, w, hh).data;
  const clear = (x: number, y: number) => {
    const i = Math.round(x - x0);
    const j = Math.round(y - y0);
    return i > 0 && j > 0 && i < w && j < hh && on[(j * w + i) * 4 + 3]! > 200;
  };
  const raw = { water: new Uint8Array(w * hh), sand: new Uint8Array(w * hh) };
  const hasWater = h.ponds.length > 0;
  const hasSand = (h.sands?.length ?? 0) > 0;
  if (hasWater || hasSand)
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        if (on[(y * w + x) * 4 + 3]! < 128) continue;
        const ux = (x0 + x + 0.5) * 256;
        const uy = (y0 + y + 0.5) * 256;
        if (hasWater && mgInWaterV3(h, ux, uy)) raw.water[y * w + x] = 1;
        else if (hasSand && mgInSandV3(h, ux, uy)) raw.sand[y * w + x] = 1;
      }
  // Each shape's edge smoothed over its nearest cells: never more than half a px from the sim's.
  const soft = (a: Uint8Array): Float32Array => {
    const f = new Float32Array(w * hh);
    for (let y = 1; y < hh - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        f[i] = (a[i]! * 4 + (a[i - 1]! + a[i + 1]! + a[i - w]! + a[i + w]!) * 2 + a[i - w - 1]! + a[i - w + 1]! + a[i + w - 1]! + a[i + w + 1]!) / 16;
      }
    return f;
  };
  const wf = hasWater ? soft(raw.water) : null;
  const sf = hasSand ? soft(raw.sand) : null;
  const water = wf ? contours(wf, w, hh, x0 + 0.5, y0 + 0.5).map(thin) : [];
  const sand = sf ? contours(sf, w, hh, x0 + 0.5, y0 + 0.5).map(thin) : [];
  const loopPath = (g: CanvasRenderingContext2D, loops: Pt[][]) => {
    g.beginPath();
    for (const l of loops) {
      l.forEach(([x, y], i) => (i === 0 ? g.moveTo : g.lineTo).call(g, x, y));
      g.closePath();
    }
  };
  const cx = h.cup.x / 256;
  const cy = h.cup.y / 256;
  const K = 2;
  const sheet = (draw: (g: CanvasRenderingContext2D) => void, linear: boolean) =>
    drawn(
      w * K,
      hh * K,
      owned,
      (g) => {
        g.scale(K, K);
        g.translate(-x0, -y0);
        draw(g);
      },
      { linear },
    );
  const mask = sheet((g) => {
    g.fillStyle = "#fff";
    g.fillRect(x0, y0, w, hh);
    // Turf with no pile standing on it: under the pads, a bridge's deck and close along the kerb.
    g.fillStyle = g.strokeStyle = "#707070";
    g.lineWidth = 4;
    trace(g);
    g.stroke();
    for (const p of h.pads ?? []) {
      g.beginPath();
      g.arc(p.x / 256, p.y / 256, p.r / 256, 0, Math.PI * 2);
      g.fill();
    }
    for (const b of h.bridges ?? []) g.fillRect(b.x0 / 256, b.y0 / 256, (b.x1 - b.x0) / 256, (b.y1 - b.y0) / 256);
    g.fillStyle = "#000";
    loopPath(g, [...water, ...sand]);
    g.fill("evenodd");
    g.beginPath();
    g.arc(cx, cy, MG_CUP_R, 0, Math.PI * 2);
    g.fill();
  }, true);
  const marks = sheet((g) => {
    trace(g);
    g.save();
    g.clip();
    for (const hl of h.hills ?? []) {
      const gr = g.createRadialGradient(hl.x / 256 - hl.r / 1024, hl.y / 256 - hl.r / 1024, 0, hl.x / 256, hl.y / 256, hl.r / 256);
      gr.addColorStop(0, "rgba(255,244,190,.3)");
      gr.addColorStop(0.7, "rgba(255,244,190,.05)");
      gr.addColorStop(1, "rgba(0,26,10,.24)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(hl.x / 256, hl.y / 256, hl.r / 256, 0, Math.PI * 2);
      g.fill();
    }
    for (const sw of h.swells ?? []) {
      const gr = g.createRadialGradient(sw.x / 256, sw.y / 256, 0, sw.x / 256, sw.y / 256, sw.r / 256);
      gr.addColorStop(0, sw.k > 0 ? "rgba(0,26,10,.22)" : "rgba(255,244,190,.2)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(sw.x / 256, sw.y / 256, sw.r / 256, 0, Math.PI * 2);
      g.fill();
    }
    // The way a slope runs.
    g.strokeStyle = "rgba(240,255,220,.3)";
    g.lineWidth = 2.2;
    g.lineCap = g.lineJoin = "round";
    for (const sl of h.slopes) {
      const mx = (sl.x0 + sl.x1) / 512;
      const my = (sl.y0 + sl.y1) / 512;
      const l = Math.hypot(sl.ax, sl.ay) || 1;
      const dx = sl.ax / l;
      const dy = sl.ay / l;
      for (let k = -1; k <= 1; k++) {
        const ox = mx + dx * k * 16;
        const oy = my + dy * k * 16;
        g.beginPath();
        g.moveTo(ox - dx * 6 - dy * 8, oy - dy * 6 + dx * 8);
        g.lineTo(ox, oy);
        g.lineTo(ox - dx * 6 + dy * 8, oy - dy * 6 - dx * 8);
        g.stroke();
      }
    }
    // The turf darkens into the foot of the kerb.
    g.strokeStyle = "rgba(4,20,10,.16)";
    for (const lw of [14, 9, 5]) {
      g.lineWidth = lw;
      trace(g);
      g.stroke();
    }
    g.restore();
    // Tunnels: in at the dark mouth, out at the ringed one.
    for (const t of h.tunnels ?? []) {
      g.fillStyle = "#0a0d14";
      g.beginPath();
      g.arc(t.x / 256, t.y / 256, MG_TUNNEL_R, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(4,20,10,.45)";
      g.beginPath();
      g.arc(t.ox / 256, t.oy / 256, MG_TUNNEL_R, 0, Math.PI * 2);
      g.fill();
    }
    // The landing pads' floors, each exactly its sim circle.
    for (const p of h.pads ?? []) {
      const x = p.x / 256;
      const y = p.y / 256;
      const rr = p.r / 256;
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      g.fillStyle = p.kind === MG_PAD_ABSORB ? "#0c4a22" : p.kind === MG_PAD_SPRING ? "#0a1c14" : "#22418a";
      g.fill();
      if (p.kind === MG_PAD_ABSORB || p.kind === MG_PAD_SPRING) continue;
      // The steering plate: navy in a brass rim, its arrow the way it sends the ball.
      g.strokeStyle = "#d9a441";
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(x, y, rr - 1.2, 0, Math.PI * 2);
      g.stroke();
      const dx = p.dx / 4096;
      const dy = p.dy / 4096;
      const q = (a: number, b: number): Pt => [x + (dx * a - dy * b) * rr, y + (dy * a + dx * b) * rr];
      g.fillStyle = "#f6ecd9";
      g.beginPath();
      [q(0.68, 0), q(0.1, 0.46), q(0.1, 0.17), q(-0.58, 0.17), q(-0.58, -0.17), q(0.1, -0.17), q(0.1, -0.46)].forEach(([a, b], i) => (i === 0 ? g.moveTo : g.lineTo).call(g, a, b));
      g.closePath();
      g.fill();
    }
  }, false);
  return { mask, marks, x: x0, y: y0, w, h: hh, water, sand, open: clear };
}

/* ============================== The hole ============================== */

interface HoleParts {
  group: Group;
  /** Stands in the pier's own frame: the lamps and strings of bulbs along this hole. */
  street: Group;
  mills: { hub: Group; m: NonNullable<MgHole["windmills"]>[number] }[];
  owned: Owned;
  mask: Texture;
  ground: Ground;
  flag: Mesh;
  flagBase: Float32Array;
  pin: Group;
  gain: { value: number };
}
const FLAG_W = 0.5;
const FLAG_H = 0.34;

/** The kerb: painted timber with a rounded top and a brass line, its inner face on the fairway's edge, mitred at its corners. */
function kerb(b: Batch, h: MgHole, p: Paints): void {
  const pts: Pt[] = [];
  for (const [x, y] of pierOutline(h)) {
    const q: Pt = [x * M, y * M];
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 1e-4) pts.push(q);
  }
  const n = pts.length;
  const way = Math.sign(turnOf(pts));
  const W = 2 * MG3D_FENCE_T * M;
  const prof: Pt[] = [[0, -0.12], [0, 0.1], [0.012, 0.128], [0.04, 0.14], [W - 0.04, 0.14], [W - 0.012, 0.128], [W, 0.1], [W, -0.12]];
  const out = (i: number): Pt => {
    const a = pts[((i % n) + n) % n]!;
    const c = pts[(i + 1 + n) % n]!;
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [((c[1] - a[1]) / l) * way, (-(c[0] - a[0]) / l) * way];
  };
  /** A corner's outward way, long enough that both sides keep their thickness. */
  const mitre = (i: number): Pt => {
    const a = out(i - 1);
    const c = out(i);
    const k = 1 / Math.max(0.3, 1 + a[0] * c[0] + a[1] * c[1]);
    return [(a[0] + c[0]) * k, (a[1] + c[1]) * k];
  };
  for (let i = 0; i < n; i++) {
    const A = pts[i]!;
    const B = pts[(i + 1) % n]!;
    const ma = mitre(i);
    const mb = mitre(i + 1);
    const pos: number[] = [];
    const ix: number[] = [];
    for (const [w, y] of prof) pos.push(A[0] + ma[0] * w, y, A[1] + ma[1] * w, B[0] + mb[0] * w, y, B[1] + mb[1] * w);
    for (let j = 0; j < prof.length - 1; j++) {
      const a = j * 2;
      if (way > 0) ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    b.add(g, p.cream);
    const mid = W / 2;
    b.rod([A[0] + ma[0] * mid, 0.141, A[1] + ma[1] * mid], [B[0] + mb[0] * mid, 0.141, B[1] + mb[1] * mid], 0.01, p.brass, 6);
  }
}

/** One of the windmill's sails: a cream lattice, its cloth red or navy, bulbs up its spar. */
function sail(p: Paints, w: number, L: number, k: number, owned: Owned, gain: { value: number }): Group {
  const arm = new Group();
  const b = new Batch();
  b.rod([0, 0, 0], [0, -L, 0], 0.022, p.cream, 8, 0.015);
  const from = 0.24;
  const rungs = 7;
  for (let j = 0; j <= rungs; j++) b.add(new BoxGeometry(w, 0.014, 0.014), p.cream, [0, -lerp(from, L - 0.01, j / rungs), 0]);
  for (const u of [-w / 2 + 0.008, w / 2 - 0.008]) b.add(new BoxGeometry(0.016, L - from, 0.014), p.cream, [u, -(L + from) / 2, 0]);
  b.add(new PlaneGeometry(w / 2 - 0.02, L - from - 0.03), k % 2 ? p.sailRed : p.sailNavy, [w / 4, -(L + from) / 2, -0.004]);
  const lights: Glow[] = [];
  for (let j = 0; j < 5; j++) {
    const y = -lerp(0.3, L - 0.06, j / 4);
    b.add(new SphereGeometry(0.021, 8, 6), p.bulb, [0, y, 0.026]).add(new SphereGeometry(0.021, 8, 6), p.bulb, [0, y, -0.026]);
    lights.push({ at: [0, y, 0.04], size: 0.18, color: "#ffbf70", op: 0.42 });
  }
  b.into(arm, owned);
  arm.add(glows(lights, owned, gain));
  return arm;
}

function buildHole(h: MgHole, p: Paints, owned: Owned, number: number, software: boolean): HoleParts {
  const group = new Group();
  const street = new Group();
  const gain = { value: 1 };
  const b = new Batch();
  const flat = new Batch(false);
  const lights: Glow[] = [];
  const own = <T extends { dispose(): void }>(x: T): T => (owned.push(x), x);
  const g = groundOf(h, owned);
  const box = { x: g.x * M, z: g.y * M, w: g.w * M, h: g.h * M };

  // The turf, cut away where the mask is black; its pile's stripes and the pile itself keep to the same marks.
  const alpha = own(g.mask.clone());
  alpha.repeat.set(1 / box.w, 1 / box.h);
  alpha.offset.set(-box.x / box.w, 1 + box.z / box.h);
  const turf = own(p.turf.clone());
  turf.alphaMap = alpha;
  turf.alphaTest = 0.3;
  turf.alphaToCoverage = !software;
  const outline = new Shape();
  {
    const q: Pt[] = pierOutline(h);
    const way = Math.sign(turnOf(q));
    // Run out under the kerb by 3 px.
    q.forEach(([x, y], i) => {
      const n = q.length;
      const a = q[(i + n - 1) % n]!;
      const e = q[(i + 1) % n]!;
      const u = (s: Pt, t: Pt): Pt => {
        const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1;
        return [((t[1] - s[1]) / l) * way, (-(t[0] - s[0]) / l) * way];
      };
      const n1 = u(a, [x, y]);
      const n2 = u([x, y], e);
      const X = (x + (n1[0] + n2[0]) * 1.5) * M;
      const Y = -(y + (n1[1] + n2[1]) * 1.5) * M;
      if (i === 0) outline.moveTo(X, Y);
      else outline.lineTo(X, Y);
    });
    outline.closePath();
  }
  const lay = (geo: BufferGeometry, m: Material, y: number, order = 0): Mesh => {
    const x = new Mesh(own(geo), m);
    x.rotation.x = -Math.PI / 2;
    x.position.y = y;
    x.receiveShadow = true;
    x.renderOrder = order;
    group.add(x);
    return x;
  };
  lay(new ShapeGeometry(outline), turf, 0);
  const marks = own(new MeshStandardMaterial({ map: g.marks, transparent: true, depthWrite: false, roughness: 0.9, envMapIntensity: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const sheet = lay(new PlaneGeometry(box.w, box.h), marks, 0.002, 1);
  sheet.position.x = box.x + box.w / 2;
  sheet.position.z = box.z + box.h / 2;

  // Water: sunk a little, with stones round its bank.
  const r = rng((h.holeId ?? 3) * 977 + 13);
  for (const s of shapesOf(g.water)) lay(new ShapeGeometry(s), p.water, -0.05);
  for (const s of shapesOf(g.sand)) lay(new ShapeGeometry(s), p.sand, -0.012);
  const bridges = (h.bridges ?? []).map((q) => ({ x0: q.x0 / 256, y0: q.y0 / 256, x1: q.x1 / 256, y1: q.y1 / 256 }));
  const onDeck = (x: number, y: number, by: number) => bridges.some((q) => x > q.x0 - by && x < q.x1 + by && y > q.y0 - by && y < q.y1 + by);
  const walk = (loop: Pt[], step: number, fn: (x: number, y: number, a: number) => void) => {
    let left = 0;
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i]!;
      const e = loop[(i + 1) % loop.length]!;
      const l = Math.hypot(e[0] - a[0], e[1] - a[1]);
      for (; left < l; left += step) fn(a[0] + ((e[0] - a[0]) * left) / l, a[1] + ((e[1] - a[1]) * left) / l, Math.atan2(e[1] - a[1], e[0] - a[0]));
      left -= l;
    }
  };
  const stones: Matrix4[] = [];
  for (const loop of g.water) {
    // The bank below the turf.
    const pos: number[] = [];
    loop.forEach(([x, y], i) => {
      const e = loop[(i + 1) % loop.length]!;
      pos.push(x * M, 0, y * M, x * M, -0.09, y * M, e[0] * M, 0, e[1] * M, e[0] * M, 0, e[1] * M, x * M, -0.09, y * M, e[0] * M, -0.09, e[1] * M);
    });
    const bank = new BufferGeometry();
    bank.setAttribute("position", new Float32BufferAttribute(pos, 3));
    bank.computeVertexNormals();
    flat.add(bank, p.cream);
    walk(loop, 9.5, (x, y, a) => {
      if (!g.open(x, y) || onDeck(x, y, 3)) return;
      const q = new Quaternion().setFromEuler(new Euler(0, -a, 0));
      stones.push(new Matrix4().compose(new Vector3(x * M, -0.012, y * M), q, new Vector3(0.085 * (1.05 + r() * 0.2), 0.04 + r() * 0.012, 0.048)));
    });
  }
  if (stones.length) {
    const ball = own(new SphereGeometry(1, 12, 8));
    for (const [k, m] of [[0, p.stoneA], [1, p.stoneB]] as const) {
      const mine = stones.filter((_, i) => i % 2 === k);
      const im = new InstancedMesh(ball, m, mine.length);
      mine.forEach((q, i) => im.setMatrixAt(i, q));
      im.castShadow = im.receiveShadow = true;
      group.add(im);
      own(im);
    }
  }
  // Sand: a green lip round it.
  for (const loop of g.sand) {
    const pts = loop.map(([x, y]) => new Vector3(x * M, 0, y * M));
    if (pts.length > 3) flat.add(new TubeGeometry(new CatmullRomCurve3(pts, true), Math.min(260, pts.length * 3), 0.014, 6, true), p.sandLip);
  }

  kerb(b, h, p);
  // Every other wall, on its collision bounds: cream timber under a red rail; a bridge's own rails stand open.
  for (const w of mg3dWalls(h)) {
    if (w.kind === "fence") continue;
    const l = Math.hypot(w.bx - w.ax, w.by - w.ay);
    const mx = (w.ax + w.bx) / 2;
    const my = (w.ay + w.by) / 2;
    const rot: V3 = [0, -Math.atan2(w.by - w.ay, w.bx - w.ax), 0];
    const len = (l + 2 * w.ext) * M;
    const thick = 2 * w.half * M;
    if (w.kind === "log" && onDeck(mx, my, 5)) {
      b.add(new BoxGeometry(len, 0.05, thick), p.cream, [mx * M, 0.025, my * M], rot);
      const posts = Math.max(2, Math.round(len / 0.5) + 1);
      const at = (u: number, y: number): V3 => [lerp(w.ax, w.bx, u) * M, y, lerp(w.ay, w.by, u) * M];
      for (let i = 0; i < posts; i++) b.rod(at(i / (posts - 1), 0), at(i / (posts - 1), 0.25), 0.02, p.white, 8);
      b.rod(at(0, 0.23), at(1, 0.23), 0.018, p.white, 8);
      continue;
    }
    const cap = w.kind === "castle" ? 0 : 0.03;
    b.add(new BoxGeometry(len, w.h - cap, thick), p.cream, [mx * M, (w.h - cap) / 2, my * M], rot);
    if (cap) b.add(new BoxGeometry(len, cap, thick), p.red, [mx * M, w.h - cap / 2, my * M], rot);
    else
      for (let d = 6; d < l - 4; d += 14) {
        const u = d / l;
        b.add(new BoxGeometry(7 * M, 0.1, thick), p.cream, [lerp(w.ax, w.bx, u) * M, w.h + 0.05, lerp(w.ay, w.by, u) * M], rot);
      }
  }
  for (const q of h.bridges ?? []) {
    const w = ((q.x1 - q.x0) / 256) * M;
    const d = ((q.y1 - q.y0) / 256) * M;
    const deck = new PlaneGeometry(w, d);
    const uv = deck.attributes["uv"]!;
    // The planks lie across the way over: every bridge is crossed down the hole.
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 0.8, uv.getY(i) * d * 0.8);
    flat.add(deck, p.bridge, [((q.x0 + q.x1) / 512) * M, 0.006, ((q.y0 + q.y1) / 512) * M], [-Math.PI / 2, 0, 0]);
  }

  // The buildings on the gates.
  const mills: HoleParts["mills"] = [];
  const windows = (at: V3, face: V3[]) => {
    for (const d of face) {
      const yaw = Math.atan2(d[0], d[2]);
      const q: V3 = [at[0] + d[0], at[1], at[2] + d[2]];
      b.add(new CircleGeometry(0.075, 18), p.window, q, [0, yaw, 0]).add(new TorusGeometry(0.08, 0.012, 6, 22), p.brass, q, [0, yaw, 0]);
    }
  };
  for (const q of h.gates ?? []) {
    const ax = q.across;
    if (q.kind === "castle") {
      // The arch over the gate, above any chip's flight, with a lamp either side.
      const half = q.half / 256;
      const cx = q.cx / 256;
      const cy = q.cy / 256;
      b.add(new BoxGeometry((ax ? 2 * half + 4 : 9) * M, 0.14, (ax ? 9 : 2 * half + 4) * M), p.red, [cx * M, 0.62, cy * M]);
      for (const side of [-1, 1]) {
        const at: V3 = [(ax ? cx + side * (half + 6) : cx) * M, 0.74, (ax ? cy : cy + side * (half + 6)) * M];
        b.add(new SphereGeometry(0.045, 10, 8), p.bulb, at);
        lights.push({ at, size: 0.5, color: "#ffc27a", op: 0.7 });
      }
      continue;
    }
    const boxes = q.boxes ?? [];
    for (const b of boxes) {
      const w = (b.x1 - b.x0) / 256;
      const d = (b.y1 - b.y0) / 256;
      const house = new Mesh(own(new BoxGeometry(w * M, 0.6, d * M)), p.cream);
      house.position.set(((b.x0 + b.x1) / 512) * M, 0.3, ((b.y0 + b.y1) / 512) * M);
      house.castShadow = house.receiveShadow = true;
      group.add(house);
    }
    if (boxes.length !== 2) continue;
    const x0 = (Math.min(boxes[0]!.x0, boxes[1]!.x0) / 256) * M;
    const x1 = (Math.max(boxes[0]!.x1, boxes[1]!.x1) / 256) * M;
    const z0 = (Math.min(boxes[0]!.y0, boxes[1]!.y0) / 256) * M;
    const z1 = (Math.max(boxes[0]!.y1, boxes[1]!.y1) / 256) * M;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    // The doorway between the two boxes: its cream head, its brass arch on both faces.
    const lo = ax ? (Math.min(boxes[0]!.x1, boxes[1]!.x1) / 256) * M : (Math.min(boxes[0]!.y1, boxes[1]!.y1) / 256) * M;
    const hi = ax ? (Math.max(boxes[0]!.x0, boxes[1]!.x0) / 256) * M : (Math.max(boxes[0]!.y0, boxes[1]!.y0) / 256) * M;
    const door = (hi - lo) / 2;
    const mid = (hi + lo) / 2;
    const deep = ax ? z1 - z0 : x1 - x0;
    const head = new Shape();
    const spring = Math.max(0.18, 0.56 - door);
    head.moveTo(-door, 0.6);
    head.lineTo(-door, spring);
    head.absellipse(0, spring, door, 0.54 - spring, Math.PI, 0, true, 0);
    head.lineTo(door, 0.6);
    head.closePath();
    const turn: V3 = [0, ax ? 0 : Math.PI / 2, 0];
    for (const side of [-1, 1]) {
      const face: V3 = ax ? [mid, 0, cz + side * (deep / 2 - 0.004)] : [cx + side * (deep / 2 - 0.004), 0, mid];
      const f = new ShapeGeometry(head, 14);
      b.add(f, p.cream, face, turn);
      const arch: Vector3[] = [new Vector3(-door, 0, 0), new Vector3(-door, spring, 0)];
      for (let i = 1; i < 12; i++) {
        const a = Math.PI - (i / 12) * Math.PI;
        arch.push(new Vector3(Math.cos(a) * door, spring + Math.sin(a) * (0.54 - spring), 0));
      }
      arch.push(new Vector3(door, spring, 0), new Vector3(door, 0, 0));
      b.add(new TubeGeometry(new CatmullRomCurve3(arch, false, "catmullrom", 0.1), 40, 0.02, 6), p.brass, face, turn);
    }
    const w = x1 - x0;
    const d = z1 - z0;
    const tr = Math.min(w, d) * 0.44;
    const top = tr * 0.72;
    b.add(new BoxGeometry(w + 0.05, 0.06, d + 0.05), p.red, [cx, 0.63, cz])
      .add(new TorusGeometry(tr + 0.01, 0.022, 8, 40), p.brass, [cx, 0.67, cz], [Math.PI / 2, 0, 0])
      .add(new CylinderGeometry(top, tr, 1.24, 32, 1, true), p.tower, [cx, 1.28, cz])
      .add(new LatheGeometry([[0.0001, 0.6], [0.22, 0.54], [0.55, 0.35], [0.84, 0.12], [1.12, 0], [1, -0.02]].map(([a, y]) => new Vector2(a! * top, y!)).reverse(), 28), p.copper, [cx, 1.9, cz])
      .add(new SphereGeometry(0.05, 12, 8), p.brass, [cx, 2.52, cz]);
    const rw = lerp(tr, top, 0.72) + 0.008;
    windows([cx, 1.55, cz], ax ? [[0, 0, rw], [0, 0, -rw]] : [[rw, 0, 0], [-rw, 0, 0]]);
  }
  for (const m of h.windmills ?? []) {
    // The sails turn in the wall's plane, 1 px in front of the house on the side away from it, about a hub MG_MILL_H
    // (m.h) above the doorway: a sail pointing φ from straight down meets the felt H·tan φ along the wall, exactly where
    // the sim puts its foot (mgSails).
    const H = (m.h ?? MG_MILL_H) * M;
    const L = H / Math.cos((MG_MILL_PHI / 65536) * Math.PI * 2) + 0.04;
    const hub = new Group();
    hub.position.set((m.x / 256) * M + (m.across ? 0 : M), H, (m.y / 256) * M + (m.across ? M : 0));
    for (let k = 0; k < 4; k++) {
      const arm = sail(p, (m.sw ?? V3_SAIL_W) * M, L, k, owned, gain);
      arm.userData["k"] = k;
      hub.add(arm);
    }
    const nose = new Batch();
    nose.add(new CylinderGeometry(0.075, 0.075, 0.12, 20), p.brass, [0, 0, 0], m.across ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]);
    nose.into(hub, owned);
    group.add(hub);
    mills.push({ hub, m });
  }
  // Towers, boulders and planters on their circles.
  const towers = new Set(h.towers ?? []);
  (h.towers ?? []).forEach((t, i) => {
    const r = (t.r / 256) * M;
    const x = (t.x / 256) * M;
    const z = (t.y / 256) * M;
    b.add(new CylinderGeometry(r, r, 1.15, 16), i % 2 ? p.towerNavy : p.tower, [x, 0.575, z])
      .add(new TorusGeometry(r * 0.97, 0.018, 6, 28), p.brass, [x, 1.15, z], [Math.PI / 2, 0, 0])
      .add(new ConeGeometry(r, 0.5, 24), p.copper, [x, 1.41, z])
      .add(new SphereGeometry(0.04, 10, 8), p.brass, [x, 1.68, z]);
  });
  for (const c of h.planters) {
    if (towers.has(c)) continue;
    const r = (c.r / 256) * M;
    const x = (c.x / 256) * M;
    const z = (c.y / 256) * M;
    b.add(new CylinderGeometry(r, r * 0.9, 0.22, 16), p.pot, [x, 0.11, z])
      .add(new TorusGeometry(r * 0.96, 0.014, 6, 26), p.brass, [x, 0.2, z], [Math.PI / 2, 0, 0])
      .add(new IcosahedronGeometry(r * 0.92, 1), p.leaf, [x, 0.22 + r * 0.6, z]);
  }
  for (const c of h.rocks) {
    const r = (c.r / 256) * M;
    b.add(new IcosahedronGeometry(r, 0), p.rock, [(c.x / 256) * M, r * 0.45, (c.y / 256) * M], [0, c.x % 6, 0], [1, 0.65, 1]);
  }
  for (const q of h.pads ?? []) {
    const x = (q.x / 256) * M;
    const z = (q.y / 256) * M;
    const R = (q.r / 256) * M;
    if (q.kind === MG_PAD_ABSORB) {
      if (!software) group.add(own(plush(x, z, R, owned)));
    } else if (q.kind === MG_PAD_SPRING) springPad(b, p, x, z, R);
  }
  // Tunnels: a hoop over each mouth, red in, navy out. The loop: a ribbon of turf thrown right over its lane.
  for (const t of h.tunnels ?? [])
    for (const [x, y, dx, dy, m] of [[t.x, t.y, h.cup.x - t.x, h.cup.y - t.y, p.red], [t.ox, t.oy, h.cup.x - t.ox, h.cup.y - t.oy, p.navy]] as const) {
      const at: V3 = [(x / 256) * M, 0, (y / 256) * M];
      const rot: V3 = [0, Math.atan2(dx, dy), 0];
      b.add(new TorusGeometry(MG_TUNNEL_R * M * 1.3, 0.034, 10, 26, Math.PI), m, at, rot).add(new TorusGeometry(MG_TUNNEL_R * M * 1.3 + 0.036, 0.011, 6, 26, Math.PI), p.brass, at, rot);
    }
  for (const l of h.loops ?? []) turfLoop(b, p, l, lights);

  // The cup, the pin and the flag with the hole's number.
  const cup = mg3dUnits(h.cup.x, h.cup.y);
  const cr = MG_CUP_R * M;
  flat
    .add(new CylinderGeometry(cr, cr * 0.95, 0.11, 32, 1, true), p.cream, [cup[0], -0.055, cup[2]])
    .add(new CircleGeometry(cr * 0.96, 28), p.dark, [cup[0], -0.108, cup[2]], [-Math.PI / 2, 0, 0])
    .add(new TorusGeometry(cr + 0.004, 0.009, 8, 40), p.white, [cup[0], 0.003, cup[2]], [Math.PI / 2, 0, 0]);
  const pin = new Group();
  pin.position.set(cup[0], 0, cup[2]);
  const pole = new Batch();
  pole.rod([0, -0.1, 0], [0, MG3D_PIN_H, 0], 0.014, p.white, 10).add(new SphereGeometry(0.03, 12, 8), p.brass, [0, MG3D_PIN_H + 0.02, 0]);
  pole.into(pin, owned);
  const flagMat = own(
    new MeshStandardMaterial({
      map: drawn(256, 176, owned, (c) => {
        c.fillStyle = "#14285f";
        c.fillRect(0, 0, 256, 176);
        c.fillStyle = "#e3b04b";
        c.fillRect(0, 0, 256, 10);
        c.fillRect(0, 166, 256, 10);
        c.font = "800 122px Archivo, system-ui, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#fff";
        c.fillText(String(number), 122, 96);
      }),
      side: DoubleSide,
      roughness: 0.7,
    }),
  );
  const flagGeo = own(new PlaneGeometry(FLAG_W, FLAG_H, 18, 4));
  flagGeo.translate(FLAG_W / 2, 0, 0);
  const flag = new Mesh(flagGeo, flagMat);
  flag.position.set(0.012, 1.13, 0);
  flag.castShadow = true;
  pin.add(flag);
  group.add(pin);

  b.into(group, owned);
  flat.into(group, owned);
  if (lights.length) group.add(glows(lights, owned, gain));

  // The lamps and strings of bulbs beside this hole, in the pier's own frame.
  const s = new Batch(false);
  const sl: Glow[] = [];
  const W = (h.box.w * M) / 2 + 1.1;
  const near = (h.box.h * M) / 10.4;
  const lamps: V3[] = [[-W, 0, -9.9], [W, 0, -9.9], [-W + 0.3, 0, FAR_KERB * -0.5 - 0.05], [W - 0.3, 0, FAR_KERB * -0.5 - 0.05]];
  for (const [x, , z] of lamps) lampPost(s, p, x, z, 3.1, sl);
  bulbString(s, p, [-W, 3.1, -9.9], [W, 3.1, -9.9], 15, 0.42, sl);
  for (const side of [-1, 1]) {
    bulbString(s, p, [side * W, 3.1, -9.9], [side * (W - 0.3), 3.1, -4.6], 10, 0.4, sl);
    bulbString(s, p, [side * (W - 0.3), 3.1, -4.6], [side * (W + 0.5), 3.3, 1.8 * near], 11, 0.45, sl);
  }
  s.into(street, owned);
  street.add(glows(sl, owned, gain));
  if (!software)
    for (const x of [-W, W]) {
      const l = new PointLight("#ffc88a", 9, 9, 1.7);
      l.position.set(x, 3.1, -9.7);
      street.add(l);
    }
  return { group, street, mills, owned, mask: g.mask, ground: g, flag, flagBase: new Float32Array((flagGeo.attributes["position"] as BufferAttribute).array), pin, gain };
}

/** Spring turf: a taut round of lime turf held off the ground on a ring of steel coils, all inside the pad's circle. */
function springPad(b: Batch, p: Paints, x: number, z: number, r: number): void {
  const H = 0.075;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    const P: Vector3[] = [];
    for (let j = 0; j <= 20; j++) {
      const t = j / 20;
      const q = t * 6.283 * 3;
      P.push(new Vector3(x + Math.cos(a) * r * 0.9 + Math.cos(q) * 0.022, t * H, z + Math.sin(a) * r * 0.9 + Math.sin(q) * 0.022));
    }
    b.add(new TubeGeometry(new CatmullRomCurve3(P), 30, 0.006, 4), p.steel);
  }
  const prof = [[0.0001, 0.012], [r * 0.6, 0.01], [r * 0.93, 0.002], [r * 0.95, -0.014], [0.0001, -0.014]].map(([u, v]) => new Vector2(u, v)).reverse();
  b.add(new LatheGeometry(prof, 36), p.spring, [x, H, z]).add(new TorusGeometry(r - 0.018, 0.018, 8, 44), p.white, [x, H, z], [Math.PI / 2, 0, 0]);
}

/** The loop: a ribbon of turf with cream edges and lit red ribs, in at one of the sim's ends and out at the other. */
function turfLoop(b: Batch, p: Paints, l: NonNullable<MgHole["loops"]>[number], lights: Glow[]): void {
  const A = new Vector3((l.ax / 256) * M, 0, (l.ay / 256) * M);
  const B = new Vector3((l.bx / 256) * M, 0, (l.by / 256) * M);
  const on = B.clone().sub(A);
  const len = on.length();
  on.normalize();
  const side = new Vector3(-on.z, 0, on.x);
  const r = 0.62;
  const w = 0.32;
  const N = 90;
  const at = (t: number): Vector3 => {
    const a = t * Math.PI * 2;
    return A.clone()
      .addScaledVector(on, lerp(0, len, t) + Math.sin(a) * r)
      .addScaledVector(side, lerp(-w * 0.1, w * 0.1, smooth(0.08, 0.92, t)))
      .setY(r - Math.cos(a) * r + 0.012);
  };
  const pos: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  const e1: Vector3[] = [];
  const e2: Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    const c = at(i / N);
    const q1 = c.clone().addScaledVector(side, -w / 2);
    const q2 = c.clone().addScaledVector(side, w / 2);
    e1.push(q1);
    e2.push(q2);
    pos.push(...q1.toArray(), ...q2.toArray());
    uv.push(0, (i / N) * 4.5, w, (i / N) * 4.5);
    if (i) {
      const k = i * 2;
      ix.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  b.add(g, p.ribbon);
  for (const e of [e1, e2]) b.add(new TubeGeometry(new CatmullRomCurve3(e), 110, 0.024, 6), p.cream);
  const basis = new Matrix4().makeBasis(side, UP, on.clone().negate());
  for (let i = 6; i < N - 4; i += 6) {
    const c = at(i / N);
    const a = (i / N) * Math.PI * 2;
    const m = new Matrix4().makeTranslation(c.x - on.x * -Math.sin(a) * -0.03, c.y - Math.cos(a) * 0.03, c.z - on.z * -Math.sin(a) * -0.03).multiply(basis).multiply(new Matrix4().makeRotationX(a));
    b.addM(new BoxGeometry(w + 0.09, 0.026, 0.045), i % 12 ? p.red : p.cream, m);
    if (i % 12 === 0) for (const q of [-1, 1]) lights.push({ at: c.clone().addScaledVector(side, q * (w / 2 + 0.05)).toArray() as V3, size: 0.24, color: "#ffc27a", op: 0.7 });
  }
}
const UP = new Vector3(0, 1, 0);

/* ============================== The view ============================== */

/** How long the scene's shaders may take before the round keeps the 2D course. */
const WARM_MAX_MS = 8_000;

class MinigolfView implements ThreeView<MinigolfState> {
  private readonly owned: Owned = [];
  private readonly p: Paints;
  private readonly world: Group;
  private readonly gain = { value: 1 };
  private readonly lanterns: Lanterns;
  private readonly holes = new Map<string, HoleParts>();
  private shown = "";
  private readonly ball: Mesh;
  private readonly worn: WornBall;
  private readonly skin: SkinnedBall;
  private readonly ballShade: Mesh;
  private readonly spot: Mesh;
  private readonly spotGain = { value: 0 };
  private readonly clubs: { putter: Club; wedge: Club; swing: Group };
  private readonly clubShade: Mesh;
  private readonly ring: PowerRing;
  private readonly line: Ribbon;
  private readonly trail: Ribbon;
  private readonly pile: Pile | null;
  private readonly dusk: Dusk;
  private readonly ripple: Ripple;
  private readonly sun: DirectionalLight;
  private readonly captain: SweepCaptain;
  private fit = { w: 0, h: 0, ox: 0, oy: 0, key: "", frames: 0 };
  private roll = 0;
  private readonly rollAxis = new Vector3();
  private readonly lastBall = { x: 0, y: 0 };
  private last: { pose: CameraPose; key: string } | null = null;
  private cut: { from: CameraPose; at: number } | null = null;
  private map = { k: 0, at: 0 };

  constructor(private readonly host: ThreeHost, private readonly canvas: HTMLCanvasElement, c: PierCanvases) {
    const scene = host.scene;
    const soft = host.software;
    this.p = paints(c, this.owned);
    host.renderer.toneMappingExposure = 1.06;
    if (!soft) scene.environment = duskEnvironment(host.renderer, this.owned);
    scene.environmentIntensity = 0.72;
    scene.fog = new Fog("#b48296", 36, 400);
    const world = (this.world = buildPier(c, this.p, this.owned, this.gain));
    scene.add(world);
    world.add(new HemisphereLight("#a5bdff", "#71464f", soft ? 1.7 : 0.75));
    this.sun = new DirectionalLight("#ffd0a0", 3.1);
    this.sun.position.set(-7.5, 9, 3.2);
    this.sun.target.position.set(0, 0, -3.4);
    this.sun.castShadow = !soft;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 4;
    const sc = this.sun.shadow.camera;
    sc.left = -7.5;
    sc.right = 7.5;
    sc.top = 7.5;
    sc.bottom = -7.5;
    sc.near = 1;
    sc.far = 30;
    const low = new DirectionalLight("#ff9a66", 1.5);
    low.position.set(5, 3, -12);
    world.add(this.sun, this.sun.target, low);
    this.lanterns = new Lanterns(this.p, this.owned, this.gain);
    this.lanterns.group.position.set(0, 3.2, -10.2);
    world.add(this.lanterns.group);

    const room = soft ? null : roomEnvironment(host.renderer, this.owned);
    const own = <T extends { dispose(): void }>(x: T): T => (this.owned.push(x), x);
    this.ball = new Mesh(new SphereGeometry(MG3D_BALL_R, 40, 28), own(new MeshStandardMaterial({ color: "#e4f2ff", emissive: "#a9bcd6", emissiveIntensity: 0.09, roughness: 0.24, bumpMap: textureOf(c.dimples, this.owned, { linear: true }), bumpScale: 1.85, envMap: room, envMapIntensity: 0.9 })));
    this.ball.castShadow = true;
    this.ballShade = contact(this.owned, 0.75);
    this.ballShade.scale.setScalar(0.3);
    this.spot = glows([{ at: [0, 0, 0], size: 0.75, color: "#ffffff", op: 0.4 }], this.owned, this.spotGain);
    scene.add(this.ball, this.ballShade, this.spot);
    this.skin = new SkinnedBall(this.ball, MG3D_BALL_R, soft);
    // Both clubs hang from one pivot, their faces turned to its +z (the way the swing runs).
    const swing = new Group();
    swing.rotation.order = "YXZ";
    this.clubs = { putter: new Club(false, c, room, this.owned), wedge: new Club(true, c, room, this.owned), swing };
    for (const k of [this.clubs.putter, this.clubs.wedge]) {
      k.group.rotation.y = Math.PI;
      swing.add(k.group);
    }
    this.clubShade = contact(this.owned, 0.5);
    scene.add(swing, this.clubShade);
    this.ring = new PowerRing(this.owned);
    this.line = new Ribbon(48, this.owned, true, 0.95, 7);
    this.trail = new Ribbon(600, this.owned, false, 0.75, 4);
    this.dusk = new Dusk(this.owned);
    this.ripple = new Ripple(this.owned);
    scene.add(this.ring.mesh, this.line.mesh, this.trail.mesh, this.dusk.mesh, this.ripple.group);
    this.pile = soft ? null : new Pile(20000, this.owned);
    if (this.pile) scene.add(this.pile.mesh);
    if (soft) liteMaterials(scene);
    this.worn = new WornBall(this.ball, MG3D_BALL_R, soft);
    this.captain = new SweepCaptain(soft);
    scene.add(this.captain.group);
  }

  /** The canvas's own size and the world box's place in it (the stage writes it as data-box when the canvas fills the play area). */
  private fitCanvas(size: CanvasSize): { w: number; h: number; ox: number; oy: number } {
    const f = this.fit;
    const c = this.canvas;
    // The stage's side bleed is for a canvas in the world box: one that fills the play area is full width already.
    if ("threeFill" in c.dataset && c.style.width !== "100%") {
      c.dataset["bleedL"] = c.dataset["bleedR"] = "0";
      c.style.left = "0px";
      c.style.width = "100%";
      c.style.borderRadius = "0";
    }
    const box = c.dataset["box"] ?? "";
    const key = `${size.width}x${size.height}:${box}:${this.canvas.dataset["fillAt"] ?? ""}`;
    if (key === f.key && f.frames++ < 60) return f;
    f.key = key;
    f.frames = 0;
    f.w = this.canvas.clientWidth || size.width;
    f.h = this.canvas.clientHeight || size.height;
    const [ox, oy] = box.split(",").map(Number);
    f.ox = ox || 0;
    f.oy = oy || 0;
    return f;
  }

  /** A hole's parts, built once; the next hole's are built while the ball sits in this one's cup. */
  private partsOf(s: MinigolfState, i: number): HoleParts {
    const h = s.course[i]!;
    const key = `${h.holeId ?? 0}:${i}:${s.level}`;
    let parts = this.holes.get(key);
    if (!parts) {
      parts = buildHole(h, this.p, [], i + 1, this.host.software);
      parts.group.visible = parts.street.visible = false;
      this.host.scene.add(parts.group);
      this.world.add(parts.street);
      if (this.host.software) {
        liteMaterials(parts.group);
        liteMaterials(parts.street);
      }
      this.holes.set(key, parts);
    }
    return parts;
  }
  private show(s: MinigolfState): HoleParts {
    const i = Math.min(s.hole, MINIGOLF_HOLES - 1);
    const h = s.course[i]!;
    const parts = this.partsOf(s, i);
    const key = `${h.holeId ?? 0}:${i}:${s.level}`;
    if (key === this.shown) return parts;
    this.shown = key;
    for (const [k, q] of this.holes) {
      if (k === key) continue;
      this.host.scene.remove(q.group);
      this.world.remove(q.street);
      for (const o of q.owned) o.dispose();
      this.holes.delete(k);
    }
    parts.group.visible = parts.street.visible = true;
    // The pier stands with its far kerb on the hole's far end, looking the way the hole runs out to sea.
    const back = h.cup.y > h.tee.y;
    const far = (back ? h.box.y + h.box.h : h.box.y) * M;
    this.world.position.set((h.box.x + h.box.w / 2) * M, 0, far + (back ? -FAR_KERB : FAR_KERB));
    this.world.rotation.y = back ? Math.PI : 0;
    const g = parts.ground;
    this.pile?.on(parts.mask, g.x * M, g.y * M, g.w * M, g.h * M);
    return parts;
  }

  /** The first hole and every shader it needs, made before the view is shown: 47 of them, seconds of a frozen page in one go. */
  warm(state: Readonly<MinigolfState>): Promise<boolean> {
    this.show(state as MinigolfState);
    return this.host.compile(WARM_MAX_MS);
  }

  draw(state: Readonly<MinigolfState>, size: CanvasSize, ratio: number, nowMs: number): void {
    // A phone that can only draw it a few times a second plays the flat course (30 Dec 2026).
    leave3dIfSlow(this.host);
    const s = state as MinigolfState;
    const f = this.fitCanvas(size);
    const k = size.width / MINIGOLF_W;
    const parts = this.show(s);
    const h = mg5Hole(s);
    if (s.phase === MG_PAUSE && s.hole + 1 < MINIGOLF_HOLES && s.tick - s.holedTick > 6) this.partsOf(s, s.hole + 1);
    const end = mg5Finish(s, nowMs);
    const win = !!end && end.win;
    const lost = !!end && !end.win;
    const sweep = mg5Sweep(s, nowMs);

    // The sails on the sim's tick; once a run is won they spin up from where they stopped.
    const spun = win ? 5.2 * (end.t - (1 - Math.exp(-end.t * 1.6)) / 1.6) : 0;
    for (const mill of parts.mills) {
      const base = (mgMillAngle(mill.m, s.tick) / 65536) * Math.PI * 2 + spun;
      for (const arm of mill.hub.children) {
        const kk = arm.userData["k"] as number | undefined;
        if (kk === undefined) continue;
        const phi = base + (kk * Math.PI) / 2;
        if (mill.m.across) arm.rotation.set(0, 0, phi);
        else arm.rotation.set(-phi, Math.PI / 2, 0, "XYZ");
      }
    }
    // The lights: up at a win, out at a loss.
    const glow = win ? 1 + 0.75 * smooth(0.25, 0.9, end.t) - 0.3 * smooth(2.2, 3.2, end.t) : lost ? 1 - 0.9 * smooth(0.35, 1.3, end.t) : 1;
    this.gain.value = parts.gain.value = glow;
    const off = lost ? 1 - 0.72 * smooth(0.35, 1.3, end.t) : win ? 1 + 0.25 * smooth(0.25, 0.9, end.t) : 1;
    this.p.bulb.color.set("#ffdf9e").multiplyScalar(1.5 * off);
    this.p.globe.color.set("#ffe2ae").multiplyScalar(1.5 * off);
    this.p.window.color.set("#ffcf87").multiplyScalar(1.4 * off);
    this.lanterns.set(s.holed.reduce((n, v) => n + (v === 1 ? 1 : 0), 0));

    // The flag: a slow ripple, quicker at a win, still at a loss.
    const pos = parts.flag.geometry.attributes["position"] as BufferAttribute;
    const phase = lost ? (nowMs / 1000 - end.t) * 2.6 + 2.6 * Math.min(end.t, 0.8) : (nowMs / 1000) * 2.6 + (win ? 4 * end.t : 0);
    for (let i = 0; i < pos.count; i++) {
      const u = parts.flagBase[i * 3]!;
      pos.setY(i, parts.flagBase[i * 3 + 1]! - u * 0.08);
      pos.setZ(i, Math.sin(u * 9 - phase) * 0.045 * (u * 2));
    }
    pos.needsUpdate = true;

    // The ball. In the cup it drops until its top shows a little over the rim; the last one, on the finish's clock, right in.
    const holedNow = s.holed[Math.min(s.hole, MINIGOLF_HOLES - 1)] === 1 && (s.phase === MG_PAUSE || s.over === 1);
    const drop = holedNow ? smooth(0, 0.35, s.over ? (end?.t ?? 1) : (s.tick - s.holedTick) / 60) * MG3D_BALL_R * (s.over ? 2.3 : 1.5) : 0;
    const lift = mg3dBallLift(s);
    const bp = mg3dUnits(s.x, s.y, MG3D_BALL_R + lift - drop);
    this.ball.position.set(bp[0], bp[1], bp[2]);
    const vx = (s.x - this.lastBall.x) / 256;
    const vy = (s.y - this.lastBall.y) / 256;
    const moved = Math.hypot(vx, vy);
    if (moved > 0 && moved < 40) this.ball.rotateOnWorldAxis(this.rollAxis.set(vy / moved, 0, -vx / moved), (moved * M) / MG3D_BALL_R);
    this.lastBall.x = s.x;
    this.lastBall.y = s.y;
    this.skin.follow(0.011, nowMs);
    this.ballShade.visible = !holedNow;
    this.ballShade.position.set(bp[0], 0.009, bp[2]);
    // Sharp at contact, broader and softer through a chip. Keep a little
    // of the key light's offset on the green so height reads in motion.
    const gap = Math.min(1, lift);
    this.ballShade.position.x += gap * 0.13;
    this.ballShade.scale.setScalar(0.3 * (1 + gap * 0.96));
    (this.ballShade.material as MeshBasicMaterial).opacity = 0.82 / (1 + lift * 3.8);

    // The club, the power round the ball and the short line of the shot.
    const settled = sweep < 0;
    const tee = mg3dViewDir(h, s.x, s.y);
    this.captain.set(s.hole === 0 ? sweep : -1, bp[0], bp[2], tee.x, tee.y);
    const aiming = s.phase === MG_AIM && !s.over && settled;
    const fwd = mg3dViewDir(h, s.x, s.y);
    MG_PRESENT.forward = fwd;
    const aim = aiming ? mg5Aim(s, nowMs) : null;
    const chip = aim ? aim.chip : MG_PRESENT_TIP.chip;
    const looking = MG_PRESENT.mapOpen && !s.over;
    const face = aim ?? { dx: fwd.x, dy: fwd.y, power: 0, chip };
    const { putter, wedge, swing } = this.clubs;
    const pose = settled && !looking ? this.clubPose(s, face, aiming) : null;
    swing.visible = this.clubShade.visible = !!pose;
    if (pose) {
      const c = pose.chip ? wedge : putter;
      putter.group.visible = !pose.chip;
      wedge.group.visible = pose.chip;
      const i = Math.min(s.hole, MINIGOLF_HOLES - 1);
      c.lamps(Math.max(0, s.pars[i]! - s.strokes), s.pars[i]!);
      // It swings about the hands: back with the pull, on the ball's edge at the strike, through and away. The head
      // stays near level, as it does in a low stroke, so its lamps can always be read.
      const from = mg3dUnits(pose.x, pose.y);
      // The far end of the pull is drawn in, so the head stays on the screen (the signed frames' distance behind the
      // ball); near the ball it is the pose's own, so the face meets the ball on the strike.
      const room = f.w / f.h < 1 / 1.8 ? (pose.chip ? 2.6 : 1.3) : pose.chip ? 0.75 : 0.6;
      const back = pose.back > 0 ? room * (1 - Math.exp((-pose.back * M) / room)) : pose.back * M;
      const th = Math.asin(clamp(back / CLUB_PIVOT, -0.95, 0.95));
      const d = MG3D_BALL_R + CLUB_FACE + CLUB_PIVOT * Math.sin(th);
      const up = 0.012 + CLUB_PIVOT * (1 - Math.cos(th)) * (pose.chip ? 0.2 : 0.16) + pose.lift * (pose.chip ? 0.07 : 0.04) + (1 - pose.alpha) * 1.2;
      swing.position.set(from[0] - pose.dx * d, up, from[2] - pose.dy * d);
      // The wrists turn over after impact. At contact the head stays
      // square to the shot, including on a full-power wedge.
      const release = smooth(0, 0.5, -back);
      swing.rotation.y = Math.atan2(pose.dx, pose.dy) + release * (pose.chip ? 0.34 : 0.14);
      swing.rotation.z = -release * (pose.chip ? 0.22 : 0.08);
      swing.rotation.x = th * (pose.chip ? 0.22 : 0.1);
      this.clubShade.position.set(swing.position.x, 0.011, swing.position.z);
      this.clubShade.rotation.y = swing.rotation.y;
      this.clubShade.scale.set(0.42 + up * 0.2, 0.22 + up * 0.16, 1);
      (this.clubShade.material as MeshBasicMaterial).opacity = (0.5 * pose.alpha) / (1 + up * 6);
    }
    this.ring.mesh.visible = aiming && !looking;
    this.ring.set([bp[0], 0, bp[2]], face.dx, face.dy, aim ? aim.power : 0);
    const line = aim && !looking ? this.aimLine(s, aim, bp) : [];
    this.line.set(line, 0.021, 0.012);

    // The strokes already played on this hole: while the ball runs, and on the map.
    const rolling = !s.over && s.phase !== MG_AIM && settled && !holedNow;
    if (looking || rolling) {
      const cuts = new Set<number>();
      const pts = MG_PRESENT.trail.map((q, i): Vec3 => {
        const b = MG_PRESENT.trail[i - 1];
        if (b && Math.hypot(q.x - b.x, q.y - b.y) > 40 * 256) cuts.add(i);
        return mg3dUnits(q.x, q.y, 0.014);
      });
      if (pts.length && !cuts.size) pts.push([bp[0], 0.014, bp[2]]);
      this.trail.set(pts, looking ? 0.028 : 0.0175, looking ? 0.028 : 0.0175, cuts);
    } else this.trail.mesh.visible = false;
    if (this.pile) {
      this.pile.mesh.visible = !looking && (s.phase === MG_AIM || !s.over) && (sweep < 0 || sweep > 1.2);
      if (this.pile.mesh.visible && (s.phase === MG_AIM || s.rollTicks === 0)) this.pile.stand(bp[0], bp[2], fwd.x, fwd.y);
    }

    // The camera: the state's own, down out of the sweep, up to the map; at the end it eases once and then holds.
    const aspect = f.w / f.h;
    const stand = mg3dStand(s, f.w, f.h, { oy: f.oy, k, signs: f.h - MG5_FOOT_CSS - MG5_SIGN_CSS.bottom - MG5_SIGN_CSS.h - 8 });
    let at = mg3dPose(s, aspect, 0, stand);
    if (sweep >= 0) at = mg3dSweepPose(h, aspect, sweep, at);
    const mode = s.over ? "end" : `${s.hole}`;
    // A loss is held on the play camera as it stands: only a stroke the buzzer played out has any way left to ease.
    const eases = win || s.tick >= minigolfRunTicksFor(s.rev);
    if (this.last && this.last.key !== mode && mode === "end" && eases) this.cut = { from: this.last.pose, at: nowMs };
    if (this.cut && end && !end.still) at = mg3dMixPose(this.cut.from, at, smooth(0, 1, (nowMs - this.cut.at) / 900));
    this.last = { pose: at, key: mode };
    const step = clamp(nowMs - this.map.at, 0, 100) / 260;
    this.map.at = nowMs;
    this.map.k = clamp(this.map.k + (looking ? step : -step));
    if (this.map.k > 0 && !s.over) at = mg3dMixPose(at, mg3dPlanPose(h, f.w, f.h), smooth(0, 1, this.map.k));
    const cam = cameraMatrices(at, f.w, f.h);

    // A soft light on the ball while the camera is high over the hole.
    const high = Math.max(sweep >= 0 ? 1 - smooth(1, 1.6, sweep) : 0, this.map.k);
    this.spot.visible = high > 0.01;
    this.spotGain.value = high;
    this.spot.position.set(bp[0], 0.12, bp[2]);
    // The finish.
    const cupAt = mg3dUnits(h.cup.x, h.cup.y);
    const cq = project(cam, cupAt);
    this.dusk.set(lost ? smooth(0.3, 1.5, end.t) : 0, cq.x / f.w, cq.y / f.h, aspect);
    this.ripple.set(cupAt[0], cupAt[2], Math.atan2(at.eye[0] - cupAt[0], at.eye[2] - cupAt[2]), win ? end.t - 0.3 : 0, win ? smooth(0.28, 0.6, end.t) * (1 - 0.72 * smooth(1.3, 3, end.t)) : 0);
    // The cloth turns to the camera, so its number always reads.
    parts.pin.rotation.y = Math.atan2(at.eye[0] - parts.pin.position.x, at.eye[2] - parts.pin.position.z);

    this.host.setCamera(cam);
    this.host.render(f.w, f.h, ratio);
    // Where the ball and the cup are drawn (world px of the view).
    const toView = (c: CameraMatrices, q: Vec3) => {
      const o = project(c, q);
      return { x: (o.x - f.ox) / k, y: (o.y - f.oy) / k };
    };
    MG_PRESENT.ballAt = toView(cam, [bp[0], bp[1] + MG3D_BALL_R, bp[2]]);
    MG_PRESENT.cupAt = toView(cam, mg3dUnits(h.cup.x, h.cup.y, 0.4));
    MG_PRESENT.three = true;
    mg5Track(s, MG_PRESENT.ballAt, nowMs);
  }

  /** golfRev 7's club from the sim's own swing; before it, the club stands behind the ball while the player aims. */
  private clubPose(s: MinigolfState, aim: { dx: number; dy: number; power: number; chip: boolean }, aiming: boolean) {
    if (s.rev >= MINIGOLF_REV_CLUB) return golfClubPose(s, { ...aim }, aim.chip);
    return aiming ? { ...aim, x: s.x, y: s.y, back: 2 + aim.power * 30, lift: aim.power * 0.15, alpha: 1 } : null;
  }

  /** The start of the shot's path (the sim's own preview): along the felt for a putt, rising off it for a chip. */
  private aimLine(s: MinigolfState, aim: NonNullable<typeof MG_PRESENT.aim>, bp: Vec3): Vec3[] {
    const pv = mg5Preview(s, aim);
    const from = aim.chip ? 0.62 : 0.5;
    const reach = aim.chip ? 1.94 : 1.69;
    const l = Math.hypot(aim.dx, aim.dy) || 1;
    // It leaves the arrowhead itself, and never shows as a stub: a soft pull's runs a short way on along its own line.
    const on = (d: number, h: number): Vec3 => [bp[0] + (aim.dx / l) * d, h, bp[2] + (aim.dy / l) * d];
    const out: Vec3[] = [on(from, aim.chip ? 0.04 : 0.02)];
    let run = from;
    for (const q of pv.pts) {
      const at = mg3dPoint(q.x, q.y);
      const d = Math.hypot(at[0] - bp[0], at[2] - bp[2]);
      if (d < from + 0.03) continue;
      if (d > reach) break;
      run = d;
      out.push([at[0], aim.chip ? 0.03 + q.z * M : 0.02, at[2]]);
    }
    if (run < LINE_LEAST && out.length < 3) for (let d = run + 0.1; d <= LINE_LEAST; d += 0.1) out.push(on(d, 0.02));
    return out;
  }

  /** Nothing is written over the picture (the signs and the map button are the stage's own); the side board has the hole and the stroke. */
  overlay(_ctx: CanvasRenderingContext2D, s: MinigolfState): void {
    noteMinigolfHud(s, true);
  }

  /**
   * The player's own ball, one of two sets: the shop art build's (skins3d.ts) and the audit's (skins3dWorn.ts). The other
   * set's comes off first, so the default underneath is always put back as it was. The same place, size and turn.
   */
  setLook(look: GameLook): void {
    if (hasBallSkin3d(look.skin)) {
      this.worn.wear(null);
      this.skin.wear(look.skin);
    } else {
      this.skin.wear(null);
      this.worn.wear(look.skin);
    }
  }

  dispose(): void {
    this.worn.dispose();
    this.skin.dispose();
    this.captain.dispose();
    for (const q of this.holes.values()) for (const o of q.owned) o.dispose();
    for (const o of this.owned) o.dispose();
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<MinigolfState> = {
  supports: (state) => state.rev >= 5,
  // The pier's textures are painted while the round's intro is up.
  preload: () => {
    void loadProps(CAPTAIN_3D_URL).catch(() => undefined);
    return pierCanvases().then(() => undefined);
  },
  async create(canvas, state, onLost) {
    if (state.rev < 5) return null;
    const c = await pierCanvases();
    const host = createHost(canvas, onLost, { mustPaint: true });
    if (!host) return null;
    const view = new MinigolfView(host, canvas, c);
    if (await view.warm(state)) return view;
    // Not ready in time: this round stays on the flat course, and nothing is held against the phone (gate.ts isLoadFailure).
    view.dispose();
    throw new Error("could not load in time");
  },
};
