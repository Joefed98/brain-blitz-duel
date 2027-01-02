/**
 * All-Rounder drawn flat (docs/arcade-standard/allrounder.md "The picture"): the same meeting, camera and athlete as the 3D view, from the
 * same `arPicture`, in plain canvas shapes. It plays with reduced motion, Battery saver, a small phone or no WebGL, and draws
 * the stills. The words and the thumb are the shared HUD's. Only reads the sim.
 */
import { captainJoints, type P3 as J3 } from "@/lib/three/captainPose";
import type { CameraMatrices } from "@/lib/three/projection";
import { asStill, drawRounderHud, ROUNDER_WIN, rounderEnd, rounderStrip } from "./allrounder.hud";
import { ROUNDER_FX } from "./allrounderFx";
import { withArcadeFx } from "./arcadeFx.renderer";
import { AR_H, AR_HAMMER, AR_HIGH, AR_LONG, AR_SPRINT, AR_VAULT, AR_W, rounderGameFor, type ArState } from "./allrounder";
import { arCamera, type ArPicture, arPicture, ballAt, BOX_Y, clamp, HIGH, HIGH_HALF, LANE, LINE_Y, LONG_X, mix, type P3, RING, TALL, VAULT, VAULT_BAR_Y, VAULT_HALF } from "./allrounder.picture";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";

export { ROUNDER_WIN };
export const ROUNDER_BG = "#060b1e";
/** How long the finish plays before the performance box, ms. */
export const ROUNDER_WIN_MS = 3600;
export const ROUNDER_LOSS_MS = 2800;
export const rounderEndHoldMs = (s: ArState): number => (rounderGameFor(s.level).score(s) >= ROUNDER_WIN ? ROUNDER_WIN_MS : ROUNDER_LOSS_MS);

type Ctx = CanvasRenderingContext2D;
type V = [number, number, number];
const NEAR = 0.25;

/** A pen that draws places on the ground and over it. */
class Pen {
  readonly f: number;
  constructor(readonly c: Ctx, readonly cam: CameraMatrices) {
    this.f = (cam.proj[5]! * cam.height) / 2;
  }
  private clip(p: P3): [number, number, number] {
    const m = this.cam.viewProj, x = p[0], y = p[2], z = -p[1];
    return [m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, m[3]! * x + m[7]! * y + m[11]! * z + m[15]!];
  }
  /** Canvas px, and metres ahead of the eye (null behind it). */
  at(p: P3): { x: number; y: number; d: number } | null {
    const [x, y, w] = this.clip(p);
    return w < NEAR ? null : { x: ((x / w + 1) / 2) * this.cam.width, y: ((1 - y / w) / 2) * this.cam.height, d: w };
  }
  /** Adds a flat shape to the path, cut off at the eye. */
  add(pts: readonly P3[]): boolean {
    const q = pts.map((p) => this.clip(p));
    const out: [number, number, number][] = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i]!, b = q[(i + 1) % q.length]!;
      if (a[2] >= NEAR) out.push(a);
      if (a[2] >= NEAR !== b[2] >= NEAR) {
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), NEAR]);
      }
    }
    if (out.length < 3) return false;
    out.forEach(([x, y, w], i) => {
      const px = ((x / w + 1) / 2) * this.cam.width, py = ((1 - y / w) / 2) * this.cam.height;
      if (i) this.c.lineTo(px, py);
      else this.c.moveTo(px, py);
    });
    this.c.closePath();
    return true;
  }
  fill(pts: readonly P3[], colour: string | CanvasGradient, alpha = 1): void {
    this.c.beginPath();
    if (!this.add(pts)) return;
    this.c.globalAlpha = alpha;
    this.c.fillStyle = colour;
    this.c.fill();
    this.c.globalAlpha = 1;
  }
  /** Paint on the ground from a to b, `w` metres wide. */
  paint(a: readonly [number, number], b: readonly [number, number], w: number, colour: string, alpha = 1): void {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / d) * (w / 2), y = ((b[0] - a[0]) / d) * (w / 2);
    this.fill([[a[0] - x, a[1] - y, 0], [b[0] - x, b[1] - y, 0], [b[0] + x, b[1] + y, 0], [a[0] + x, a[1] + y, 0]], colour, alpha);
  }
  /** A round bar through places, `r` metres thick. */
  bar(pts: readonly P3[], r: number, colour: string, alpha = 1, least = 1): void {
    const c = this.c;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = colour;
    c.globalAlpha = alpha;
    let was: ReturnType<Pen["at"]> = null;
    for (const p of pts) {
      const q = this.at(p);
      if (q && was) {
        c.beginPath();
        c.moveTo(was.x, was.y);
        c.lineTo(q.x, q.y);
        c.lineWidth = Math.max(least, (2 * r * this.f) / ((q.d + was.d) / 2));
        c.stroke();
      }
      was = q;
    }
    c.globalAlpha = 1;
  }
  ball(p: P3, r: number, colour: string, alpha = 1): void {
    const q = this.at(p);
    if (!q) return;
    this.c.globalAlpha = alpha;
    this.c.fillStyle = colour;
    this.c.beginPath();
    this.c.arc(q.x, q.y, Math.max(0.8, (r * this.f) / q.d), 0, Math.PI * 2);
    this.c.fill();
    this.c.globalAlpha = 1;
  }
}

/* ------------------------------------- The bowl ------------------------------------- */
const CX = -33;
const HS = 40;
const R0 = 46;
const BEND = 14;
interface Spot {
  x: number;
  y: number;
}
const kept = new Map<number, Spot[]>();
/** The bowl's line `out` metres from its front rail. */
function ring(out: number): Spot[] {
  let l = kept.get(out);
  if (l) return l;
  const r = R0 + out;
  l = [];
  for (let i = 0; i < 5; i++) l.push({ x: CX + r, y: -HS + i * 20 });
  for (let i = 1; i <= BEND; i++) l.push({ x: CX + r * Math.cos((Math.PI * i) / BEND), y: HS + r * Math.sin((Math.PI * i) / BEND) });
  for (let i = 1; i < 5; i++) l.push({ x: CX - r, y: HS - i * 20 });
  for (let i = 1; i <= BEND; i++) l.push({ x: CX - r * Math.cos((Math.PI * i) / BEND), y: -HS - r * Math.sin((Math.PI * i) / BEND) });
  kept.set(out, l);
  return l;
}
function sweep(pen: Pen, a: readonly [number, number], b: readonly [number, number], colour: string | CanvasPattern, alpha = 1): void {
  const A = ring(a[0]), B = ring(b[0]);
  pen.c.beginPath();
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length;
    pen.add([[A[i]!.x, A[i]!.y, a[1]], [A[j]!.x, A[j]!.y, a[1]], [B[j]!.x, B[j]!.y, b[1]], [B[i]!.x, B[i]!.y, b[1]]]);
  }
  pen.c.globalAlpha = alpha;
  pen.c.fillStyle = colour;
  pen.c.fill();
  pen.c.globalAlpha = 1;
}
let people: CanvasPattern | null | undefined;
/** Everyone in the seats: small dots of cloth and faces, one picture repeated. */
function crowd(c: Ctx): CanvasPattern | null {
  if (people !== undefined || typeof document === "undefined") return people ?? null;
  const n = document.createElement("canvas");
  n.width = n.height = 96;
  const g = n.getContext("2d");
  if (!g) return (people = null);
  const cloth = ["#2a3c92", "#3350b4", "#e9edf6", "#e0a93a", "#1a86b4", "#b73646", "#39415a", "#4d5b8e"]; // design-lint-ignore: arcade art (crowd)
  let r = 7;
  const next = () => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    g.fillStyle = cloth[Math.floor(next() * cloth.length)]!;
    g.fillRect(x * 6 + (y & 1) * 3, y * 6 + 2, 4, 4);
    g.fillStyle = next() < 0.6 ? "#d9a582" : "#7c523a"; // design-lint-ignore: arcade art (crowd)
    g.fillRect(x * 6 + (y & 1) * 3 + 1, y * 6, 2, 2);
  }
  return (people = c.createPattern(n, "repeat"));
}

const BLUE = "#1034b8"; // design-lint-ignore: arcade art
const GRASS = "#0b3f33"; // design-lint-ignore: arcade art
const WHITE = "#f2f6ff"; // design-lint-ignore: arcade art
const CYAN = "#22E4FF"; // design-lint-ignore: arcade art
const GOLD = "#FFC04A"; // design-lint-ignore: arcade art
const ROUND = Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * Math.PI * 2), Math.sin((i / 40) * Math.PI * 2)] as const);

function place(c: Ctx, pen: Pen, size: CanvasSize, p: ArPicture): void {
  const sky = c.createLinearGradient(0, 0, 0, size.height * 0.6);
  sky.addColorStop(0, "#02040e"); // design-lint-ignore: arcade art (sky)
  sky.addColorStop(1, "#0b1a46"); // design-lint-ignore: arcade art (sky)
  c.fillStyle = sky;
  c.fillRect(0, 0, size.width, size.height);
  const flat = (r: number): P3[] => ring(r).map((q) => [q.x, q.y, 0] as P3);
  pen.fill([[CX - 130, -150, 0], [CX + 130, -150, 0], [CX + 130, 150, 0], [CX - 130, 150, 0]], "#0a0f1e"); // design-lint-ignore: arcade art
  // The far side first: the seats, the ribbons, the roof's edge with its lamps.
  sweep(pen, [33.8, 12], [33.8, 36], "#070b1a"); // design-lint-ignore: arcade art
  sweep(pen, [17.9, 13.1], [33, 24.6], "#1a2140"); // design-lint-ignore: arcade art
  const dots = crowd(c);
  if (dots) sweep(pen, [17.9, 13.1], [33, 24.6], dots, 0.34);
  sweep(pen, [0.9, 1.3], [15.5, 10.1], "#1f284c"); // design-lint-ignore: arcade art
  if (dots) sweep(pen, [0.9, 1.3], [15.5, 10.1], dots, 0.62);
  sweep(pen, [15.5, 11.75], [15.5, 12.85], "#1c49c8"); // design-lint-ignore: arcade art
  sweep(pen, [15.5, 12.72], [15.5, 12.85], CYAN);
  sweep(pen, [0, 0], [0, 1.25], "#14308e"); // design-lint-ignore: arcade art
  sweep(pen, [0, 0.12], [0, 0.22], CYAN);
  sweep(pen, [0, 1.12], [0, 1.25], CYAN);
  sweep(pen, [5.7, 32.8], [5.7, 33.9], "#26335e"); // design-lint-ignore: arcade art
  const lamps = ring(5.4);
  for (let i = 0; i < lamps.length; i += 2) {
    const q = pen.at([lamps[i]!.x, lamps[i]!.y, 35.4]);
    if (!q || q.x < -40 || q.x > size.width + 40 || q.y < -40) continue;
    const w = (5.4 * pen.f) / q.d, h = w * 0.36;
    c.fillStyle = p.mood < 0 ? "#3a4568" : "#eaf2ff"; // design-lint-ignore: arcade art (floodlights)
    for (let k = 0; k < 10; k++) c.fillRect(q.x - w / 2 + ((k % 5) * w) / 5, q.y - h / 2 + (k > 4 ? h / 2 : 0), w / 6.4, h / 2.7);
  }
  // The ground.
  pen.fill(flat(-0.1), BLUE);
  pen.fill(flat(-13), GRASS);
  c.beginPath();
  for (let j = -12; j <= 12; j += 2) pen.add([[CX - 33, j * 6 - 3, 0], [CX + 33, j * 6 - 3, 0], [CX + 33, j * 6 + 3, 0], [CX - 33, j * 6 + 3, 0]]);
  c.globalAlpha = 0.35;
  c.fillStyle = "#12664a"; // design-lint-ignore: arcade art
  c.save();
  c.fill();
  c.restore();
  c.globalAlpha = 1;
  if (p.ev === AR_SPRINT) {
    for (let i = 0; i < 9; i++) pen.paint([LANE * i, -76], [LANE * i, HS], 0.06, WHITE);
    pen.paint([0, LINE_Y], [8 * LANE, LINE_Y], 0.12, WHITE);
    for (const x of [-0.5, 10.26]) pen.bar([[x, LINE_Y, 0], [x, LINE_Y, 5.6]], 0.07, CYAN);
    pen.fill([[-0.6, LINE_Y, 4.65], [10.36, LINE_Y, 4.65], [10.36, LINE_Y, 5.6], [-0.6, LINE_Y, 5.6]], "#06102f"); // design-lint-ignore: arcade art
    const a = pen.at([4.88, LINE_Y, 5.12]);
    if (a && p.shot.eye[1] < LINE_Y) word(c, "FINISH", a.x, a.y, (0.8 * pen.f) / a.d, WHITE);
  }
  // The screen.
  const s = pen.at([-16, 62, 9]);
  if (s && p.ev !== AR_SPRINT && (p.ev !== AR_VAULT || p.mode === "lead")) {
    const w = (12.4 * pen.f) / s.d, h = (7 * pen.f) / s.d;
    c.fillStyle = "#0e1c5c"; // design-lint-ignore: arcade art (the screen)
    c.fillRect(s.x - w / 2, s.y - h / 2, w, h);
    c.strokeStyle = CYAN;
    c.lineWidth = Math.max(1, w / 60);
    c.strokeRect(s.x - w / 2, s.y - h / 2, w, h);
    word(c, p.board[0], s.x, s.y - h * 0.18, h * 0.17, "#dfe9ff"); // design-lint-ignore: arcade art (the screen)
    word(c, p.board[1], s.x, s.y + h * 0.16, h * 0.22, GOLD);
  }
}
function word(c: Ctx, text: string, x: number, y: number, size: number, colour: string): void {
  if (size < 4) return;
  c.font = `900 ${size}px Archivo, system-ui, sans-serif`;
  if ("fontStretch" in c) (c as unknown as { fontStretch: string }).fontStretch = "expanded";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = colour;
  c.fillText(text, x, y);
}

/* ------------------------------------- The events ------------------------------------- */
function mat(pen: Pen, x: number, y0: number, y1: number, w: number, h: number): void {
  const [l, r] = [x - w / 2, x + w / 2];
  pen.fill([[l, y0, 0], [l, y1, 0], [l, y1, h], [l, y0, h]], "#111c4c"); // design-lint-ignore: arcade art
  pen.fill([[r, y0, 0], [r, y1, 0], [r, y1, h], [r, y0, h]], "#111c4c"); // design-lint-ignore: arcade art
  pen.fill([[l, y0, h], [r, y0, h], [r, y1, h], [l, y1, h]], "#1c2f78"); // design-lint-ignore: arcade art
  pen.fill([[l, y0, 0], [r, y0, 0], [r, y0, h], [l, y0, h]], "#14215a"); // design-lint-ignore: arcade art
  pen.bar([[l, y0, h * 0.62], [r, y0, h * 0.62]], 0.02, GOLD);
  const a = pen.at([x, y0, h * 0.32]);
  if (a) word(pen.c, "JOULZ", a.x, a.y, (0.36 * pen.f) / a.d, WHITE);
}
function posts(pen: Pen, x: number, y: number, half: number, high: number): void {
  for (const s of [-1, 1]) {
    pen.bar([[x + s * (half + 0.06), y, 0], [x + s * (half + 0.06), y, high]], 0.05, "#16245c"); // design-lint-ignore: arcade art
    pen.bar([[x + s * (half + 0.06), y, 0], [x + s * (half + 0.06), y, high]], 0.02, CYAN);
  }
}
const barAt = (x: number, y: number, half: number, z: number, f: number): P3[] => [[x - half, y - 1.1 * f, mix(z, 0.5, f * f)], [x + half, y - 1.1 * f, mix(z, 0.06, f * f)]];
function band(pen: Pen, r0: number, r1: number, from: number, to: number, colour: string, alpha: number): void {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 2600));
  const at = (th: number, r: number): P3 => {
    const b = ballAt(th);
    return [RING[0] + ((b[0] - RING[0]) * r) / 1.8, RING[1] + ((b[1] - RING[1]) * r) / 1.8, 1.42 + ((b[2] - 1.42) * r) / 1.8];
  };
  const pts: P3[] = [];
  for (let i = 0; i <= n; i++) pts.push(at(mix(from, to, i / n), r0));
  for (let i = n; i >= 0; i--) pts.push(at(mix(from, to, i / n), r1));
  pen.fill(pts, colour, alpha);
}

/** What stands behind him, and what stands before him. */
function kit(pen: Pen, p: ArPicture, front: boolean): void {
  const c = pen.c;
  const [hx, hy] = HIGH;
  const [vx, vy] = VAULT;
  const eyeY = p.shot.eye[1];
  if (p.ev === AR_SPRINT) {
    if (front) return;
    for (const l of [...p.lamps].reverse()) {
      const e = l.kind < 3 ? 0.24 : 0.21;
      const col = l.kind === 0 ? GOLD : l.kind < 3 ? WHITE : CYAN;
      pen.fill([[l.x - e * 1.6, l.y - e * 1.6, 0], [l.x + e * 1.6, l.y - e * 1.6, 0], [l.x + e * 1.6, l.y + e * 1.6, 0], [l.x - e * 1.6, l.y + e * 1.6, 0]], col, 0.25);
      pen.fill([[l.x - e, l.y - e, 0], [l.x + e, l.y - e, 0], [l.x + e, l.y + e, 0], [l.x - e, l.y + e, 0]], col);
    }
  } else if (p.ev === AR_LONG) {
    if (front) return;
    const X = LONG_X;
    pen.fill([[X - 0.61, -44, 0], [X + 0.61, -44, 0], [X + 0.61, 0, 0], [X - 0.61, 0, 0]], BLUE);
    for (const e of [-0.61, 0.61]) pen.paint([X + e, -44], [X + e, 0], 0.07, WHITE);
    pen.fill([[X - 1.64, 0.86, 0], [X + 1.64, 0.86, 0], [X + 1.64, 10.74, 0], [X - 1.64, 10.74, 0]], "#1a2340"); // design-lint-ignore: arcade art
    pen.fill([[X - 1.5, 1, 0], [X + 1.5, 1, 0], [X + 1.5, 10.6, 0], [X - 1.5, 10.6, 0]], "#c99343"); // design-lint-ignore: arcade art (sand)
    for (let m = 5; m < 10; m++) pen.paint([X - 1.5, m], [X + 1.5, m], 0.05, "#fff0cf"); // design-lint-ignore: arcade art
    pen.paint([X - 0.61, -0.1], [X + 0.61, -0.1], 0.2, WHITE);
    pen.paint([X - 0.61, 0.045], [X + 0.61, 0.045], 0.09, "#ff4a4a"); // design-lint-ignore: arcade art
    for (const [a, b] of p.golds) {
      pen.fill([[X - 0.5, a, 0], [X + 0.5, a, 0], [X + 0.5, b, 0], [X - 0.5, b, 0]], GOLD, 0.45);
      for (const y of [a + 0.05, b - 0.05]) pen.paint([X - 0.5, y], [X + 0.5, y], 0.1, GOLD);
    }
    const mark = p.best ?? p.last;
    if (mark !== null) pen.paint([X - 1.5, mark], [X + 1.5, mark], 0.08, CYAN);
    for (const m of [6, 8]) {
      const a = pen.at([X + 2.05, m, 0.42]);
      if (!a) continue;
      const w = (0.62 * pen.f) / a.d;
      c.fillStyle = "#0a1026"; // design-lint-ignore: arcade art
      c.fillRect(a.x - w / 2, a.y - w / 2, w, w);
      word(c, String(m), a.x, a.y, w * 0.65, WHITE);
    }
    if (p.arc) for (let i = 1; i <= 22; i++) {
      const t = i / 22;
      pen.ball([X, p.arc.from + p.arc.far * t, 0.9 * (1 - t) + 4 * p.arc.rise * t * (1 - t) + 0.05], 0.045, "#ffdf9a"); // design-lint-ignore: arcade art
    }
  } else if (p.ev === AR_HIGH) {
    const bar = () => pen.bar(barAt(hx, hy, HIGH_HALF, p.bar, p.fallen), 0.03, "#8ff3ff", 1, 2); // design-lint-ignore: arcade art
    // He is behind the bar once he is past it.
    const past = p.him.at[1] > hy + 0.1;
    if (front) {
      if (past) bar();
      return;
    }
    pen.fill(ROUND.map(([a, b]) => [hx + 13 * a, hy - 3 + 13 * b, 0] as P3), BLUE);
    mat(pen, hx, hy + 0.45, hy + 4, 5.4, 0.66);
    posts(pen, hx, hy, HIGH_HALF, 2.72);
    if (!past) bar();
    if (p.path) {
      const q = p.path;
      for (const [w, col, a] of [[0.5, CYAN, 0.35], [0.1, "#dffbff", 0.9]] as const) // design-lint-ignore: arcade art
        for (let i = 1; i < q.length; i++) pen.paint([q[i - 1]![0], q[i - 1]![1]], [q[i]![0], q[i]![1]], w, col, a);
      const e = q[q.length - 1]!;
      pen.fill(ROUND.map(([a, b]) => [e[0] + 0.3 * a, e[1] + 0.3 * b, 0] as P3), GOLD);
    }
  } else if (p.ev === AR_HAMMER) {
    const th = (-p.angle * 65536) / (Math.PI * 2);
    if (front) {
      if (p.gold && p.ball && p.ball[1] < RING[1]) hammerBall(pen, p);
      return;
    }
    pen.fill(ROUND.map(([a, b]) => [RING[0] + 5.2 * a, RING[1] + 5.2 * b, 0] as P3), BLUE);
    const H = (17.5 * Math.PI) / 180;
    for (const e of [-1, 1]) pen.paint([RING[0] + e * 1.35 * Math.sin(H), RING[1] + 1.35 * Math.cos(H)], [RING[0] + e * 92 * Math.sin(H), RING[1] + 92 * Math.cos(H)], 0.09, WHITE);
    for (let d = 50; d <= 90; d += 10) for (let i = 0; i < 6; i++) {
      const a = -H + (2 * H * i) / 6, b = a + (2 * H) / 6;
      pen.paint([RING[0] + d * Math.sin(a), RING[1] + d * Math.cos(a)], [RING[0] + d * Math.sin(b), RING[1] + d * Math.cos(b)], 0.16, "#bfe2b0"); // design-lint-ignore: arcade art
    }
    const gap = (62 * Math.PI) / 360;
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 2 + gap + ((Math.PI * 2 - 2 * gap) * i) / 7;
      const x = RING[0] + 3.7 * Math.cos(a), y = RING[1] + 3.7 * Math.sin(a);
      if (y > eyeY + 0.5) pen.bar([[x, y, 0], [x, y, 6.2]], 0.05, "#1d3a8a"); // design-lint-ignore: arcade art
    }
    pen.fill(ROUND.map(([a, b]) => [RING[0] + 1.15 * a, RING[1] + 1.15 * b, 0] as P3), WHITE);
    pen.fill(ROUND.map(([a, b]) => [RING[0] + 1.05 * a, RING[1] + 1.05 * b, 0] as P3), "#59637c"); // design-lint-ignore: arcade art
    if (p.gold) {
      for (let i = 0; i < 12; i++) band(pen, 1.55, 2, th - p.side * i * 4600, th - p.side * (i + 1) * 4600, CYAN, 0.6 * (1 - i / 13) ** 1.5);
      band(pen, 2.06, 2.3, p.gold[0], p.gold[1], GOLD, 1);
      if (p.ball && p.ball[1] >= RING[1]) hammerBall(pen, p);
    } else if (p.ball) {
      if (p.away) pen.bar(p.away, 0.08, CYAN, 0.55);
      pen.ball(p.ball, 0.18, "#e6fcff"); // design-lint-ignore: arcade art
    }
  } else {
    const half = VAULT_HALF;
    const bar = () => pen.bar(barAt(vx, VAULT_BAR_Y, half, p.mode === "end" && p.mood < 0 ? 0.06 : p.bar, p.fallen), 0.03, p.mood > 0 ? GOLD : "#8ff3ff", 1, 2); // design-lint-ignore: arcade art
    const past = p.him.at[1] > VAULT_BAR_Y && p.mode !== "end";
    if (front) {
      if (past) bar();
      if (p.pole) pen.bar(p.pole, 0.028, GOLD, 1, 2);
      return;
    }
    pen.fill([[vx - 0.61, vy - 45, 0], [vx + 0.61, vy - 45, 0], [vx + 0.61, vy + 0.2, 0], [vx - 0.61, vy + 0.2, 0]], BLUE);
    for (const e of [-0.61, 0.61]) pen.paint([vx + e, vy - 45], [vx + e, vy + 0.2], 0.07, WHITE);
    mat(pen, vx, vy + 0.3, vy + 5.6, 5.6, 0.85);
    pen.fill([[vx - 0.3, BOX_Y - 0.7, 0], [vx + 0.3, BOX_Y - 0.7, 0], [vx + 0.3, BOX_Y, 0], [vx - 0.3, BOX_Y, 0]], "#8f9bb3"); // design-lint-ignore: arcade art
    posts(pen, vx, VAULT_BAR_Y, half, 6.6);
    if (!past) bar();
  }
}
function hammerBall(pen: Pen, p: ArPicture): void {
  const b = p.ball!;
  const c = Math.cos(p.him.yaw), n = Math.sin(p.him.yaw);
  pen.bar([[p.him.at[0] + 0.6 * c, p.him.at[1] + 0.6 * n, 1.2], b], 0.012, WHITE);
  pen.ball(b, 0.32, CYAN, 0.3);
  pen.ball(b, 0.16, "#e6fcff"); // design-lint-ignore: arcade art
}

/* -------------------------------------- The Captain -------------------------------------- */
function captain(pen: Pen, p: ArPicture): void {
  const h = p.him;
  const j = captainJoints(h.pose);
  const rad = Math.PI / 180;
  const [cp, sp, cr, sr, cy, sy] = [Math.cos(h.pitch * rad), Math.sin(h.pitch * rad), Math.cos(h.roll * rad), Math.sin(h.roll * rad), Math.cos(h.yaw), Math.sin(h.yaw)];
  const put = (q: J3): V => {
    const [x0, y0, z0] = [q[0] * TALL, q[1] * TALL, q[2] * TALL];
    const y = y0 * cr + z0 * sr * -1, z1 = y0 * sr + z0 * cr;
    const yy = y0 === 0 && z0 === 0 ? 0 : y, x = x0 * cp + z1 * sp, z = -x0 * sp + z1 * cp;
    return [h.at[0] + x * cy - yy * sy, h.at[1] + x * sy + yy * cy, h.at[2] + z];
  };
  const SUIT = "#1b2340"; // design-lint-ignore: arcade art (the Captain)
  const DARK = "#11172c"; // design-lint-ignore: arcade art (the Captain)
  const parts: { d: number; go: () => void }[] = [];
  const add = (q: V, go: () => void) => {
    const a = pen.at(q);
    if (a) parts.push({ d: a.d, go });
  };
  const limb = (a: V, b: V, r: number, colour: string) => add([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], () => pen.bar([a, b], r, colour));
  for (const s of [j.L, j.R]) {
    const [sh, el, wr, hi, kn, an] = [s.shoulder, s.elbow, s.wrist, s.hip, s.knee, s.ankle].map((q) => put(q as J3)) as [V, V, V, V, V, V];
    limb(hi, kn, 0.085, SUIT);
    limb(kn, an, 0.068, SUIT);
    limb(sh, el, 0.058, SUIT);
    limb(el, wr, 0.05, SUIT);
    const f = s.foot[0];
    limb(an, put([s.ankle[0] + f[0] * 0.16 - 0.02, s.ankle[1] + f[1] * 0.16, s.ankle[2] + f[2] * 0.16 - 0.05]), 0.055, "#39435f"); // design-lint-ignore: arcade art (the Captain)
    add(wr, () => pen.ball(wr, 0.062, "#39435f")); // design-lint-ignore: arcade art (the Captain)
    add(kn, () => pen.ball(kn, 0.05, "#c9953c")); // design-lint-ignore: arcade art (the Captain)
  }
  const [pv, ch, hd] = [put(j.pelvis as J3), put(j.chest as J3), put(j.head as J3)];
  const mid: V = [(pv[0] + ch[0]) / 2, (pv[1] + ch[1]) / 2, (pv[2] + ch[2]) / 2];
  add(mid, () => {
    pen.bar([pv, mid], 0.125, DARK);
    pen.bar([mid, ch], 0.165, SUIT);
  });
  add(hd, () => {
    pen.ball(hd, 0.148, DARK);
    const f = j.Rh[0];
    const v = put([j.head[0] + f[0] * 0.09, j.head[1] + f[1] * 0.09, j.head[2] + f[2] * 0.09]);
    const eye = pen.at(hd), look = pen.at(v);
    if (eye && look && look.d < eye.d) pen.ball(v, 0.098, CYAN);
  });
  // The cape: from both shoulders to its hem.
  const c = h.pose.cape;
  const a = c.across ?? [0, 1, 0];
  const edge = (q: J3, w: number, s: number): V => put([q[0] + a[0] * w * s, q[1] + a[1] * w * s, q[2] + a[2] * w * s]);
  const rows: [J3, number][] = [[[(j.L.shoulder[0] + j.R.shoulder[0]) / 2 - j.Rc[0][0] * 0.1, (j.L.shoulder[1] + j.R.shoulder[1]) / 2 - j.Rc[0][1] * 0.1, (j.L.shoulder[2] + j.R.shoulder[2]) / 2 - j.Rc[0][2] * 0.1], 0.17], ...c.pts.map((q, i) => [q as J3, 0.24 + 0.06 * i] as [J3, number])];
  const back = put(rows[1]![0]);
  add(back, () => {
    pen.fill([...rows.map(([q, w]) => edge(q, w, 1)), ...[...rows].reverse().map(([q, w]) => edge(q, w, -1))], "#f2b32c"); // design-lint-ignore: arcade art (the cape)
    const hem = rows.map(([q]) => put(q));
    pen.bar(hem, 0.03, "#c98a17", 0.5); // design-lint-ignore: arcade art (the cape)
  });
  parts.sort((q, r) => r.d - q.d);
  for (const q of parts) q.go();
}

function burst(pen: Pen, p: ArPicture): void {
  const b = p.burst;
  if (!b || b.t < 0) return;
  const t = b.t / 60, sand = b.kind === "sand";
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, f = ((i * 37) % 46) / 46, go = sand || p.mode !== "end" ? t : (t + i * 0.07) % 3.4;
    const sp = sand ? 1.6 * f + 0.3 : 2.4 * f + 0.5;
    const z = b.at[2] + (1.2 + 2.6 * (((i * 13) % 46) / 46)) * go * (sand ? 1 : 0.5) - (sand ? 4.9 : 0.55) * go * go;
    if (z < 0) continue;
    pen.ball([b.at[0] + Math.cos(a) * sp * go, b.at[1] + Math.sin(a) * sp * go * 0.7, z], sand ? 0.03 : 0.035, sand ? "#e0ac58" : i % 3 ? CYAN : GOLD); // design-lint-ignore: arcade art
  }
}

/** The meeting itself, without a word on it. */
function world(ctx: Ctx, size: CanvasSize, p: ArPicture, t: number): void {
  const pen = new Pen(ctx, arCamera(p.shot, size));
  place(ctx, pen, size, p);
  kit(pen, p, false);
  // His shadow.
  const g = pen.at([p.him.at[0], p.him.at[1], 0]);
  if (g && p.mode !== "end") {
    ctx.fillStyle = `rgba(2,5,18,${(0.5 / (1 + p.him.at[2])).toFixed(2)})`; // design-lint-ignore: arcade art (shadow)
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, (0.42 * pen.f) / g.d, (0.14 * pen.f) / g.d, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  captain(pen, p);
  kit(pen, p, true);
  burst(pen, p);
  if (p.mood < 0) {
    ctx.fillStyle = `rgba(2,4,14,${(0.55 * clamp(t * 2)).toFixed(2)})`; // design-lint-ignore: arcade art (the lights go down)
    ctx.fillRect(0, 0, size.width, size.height * 1.5);
  } else if (p.mood > 0) {
    ctx.fillStyle = `rgba(255,190,80,${(0.14 * clamp(t * 2)).toFixed(3)})`; // design-lint-ignore: arcade art (the winner's light)
    ctx.fillRect(0, 0, size.width, size.height * 1.5);
  }
}

export function drawRounder(ctx: Ctx, s: ArState, size: CanvasSize): void {
  const { t, won } = rounderEnd(s);
  const p = arPicture(s, t, won);
  ctx.save();
  world(ctx, size, p, t);
  rounderStrip(ctx, s, size, p, (strip) => {
    const k = strip.canvas.width / size.width;
    strip.setTransform(k, 0, 0, k, 0, -size.height * k);
    world(strip, size, p, t);
  });
  drawRounderHud(ctx, s, size, p);
  ctx.restore();
}
/** The same with a finished meeting held on its last picture (the reveal). */
export function drawRounderStill(ctx: Ctx, s: ArState, size: CanvasSize): void {
  asStill(() => drawRounder(ctx, s, size));
}

const art = new Map<string, ArcadeGame<ArState, ArcadeInputEvent | null>>();
/** The game with its flat picture on. */
export function rounderArtGame(level?: unknown): ArcadeGame<ArState, ArcadeInputEvent | null> {
  const g = rounderGameFor(level);
  const key = String(level ?? "normal");
  let a = art.get(key);
  if (!a) art.set(key, (a = { ...g, draw: withArcadeFx(ROUNDER_FX, drawRounder) }));
  return a;
}
export const ROUNDER_WORLD = { w: AR_W, h: AR_H };
