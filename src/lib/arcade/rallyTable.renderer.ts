/**
 * Rally's signed December 2026 look for rallyRev 17 (docs/design/signed-dec-2026/rally): the neon table on a 2 px pixel
 * grid, its targets lit panels set into the far wall, and the finishes' neon over it.
 *
 * Display only: everything is read from the state. The court is drawn through rallyCourt.ts's kind of camera, so a ball,
 * a bumper, a target and the paddle stand where the sim has them, at the sim's own widths.
 */
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { noteHud } from "./hudPlacement";
import { scoreOutcome, type FinishLengths, type RoundOutcome } from "@/lib/roundEnd/types";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import {
  RALLY_BUMPER_R,
  RALLY_HUD_H,
  RALLY_RUN_TICKS,
  RALLY_TARGET_W,
  RALLY_V13_RELAUNCH,
  RALLY_V16_BALL_R,
  RALLY_WALL,
  rallyBumperFromTick,
  rallyPaddleWOf,
  rallyPaddleY,
  rallyTargetLeft,
  rallyWorldH,
  rallyWorldW,
  type RallyBall,
  type RallyState,
} from "./rally";
import { RALLY_KIND_DIFFICULT, RALLY_KIND_MISSED, RALLY_KIND_STANDARD, RALLY_LANES, rallyAttackLit, rallyAttackParts } from "./rallyAttack";
import { RALLY_ATTACK_TUNING } from "./rallyAttackTuning";
import { courtAt, type RallyCourtCam } from "./rallyCourt";
import { stdScore } from "./arcadeStandard";
import { reducedMotion } from "./art.renderer";
import { ditherWash, fillShape, halo, inkAt, inkMix, pixelStage, wash, type PixelPass, type Point } from "./pixelStage.renderer";
import { ease, fireball, from, neon, ring, star } from "./signedNeon.renderer";
import { bankedSign, boxDim, signedEnd, type SignedEnd } from "./signedEnd.renderer";

type Ctx = CanvasRenderingContext2D;

export const RALLY_FINISH_MS: FinishLengths = { win: 3_200, loss: { clock: 3_000, drain: 3_200 } };

/** Won at 150 or more; else lost by the last blue ball (drain) or the clock. */
export function rallyOutcome(s: RallyState): RoundOutcome {
  return scoreOutcome(stdScore(rallyAttackParts(s) ?? [], Boolean(s.acted)), s.dead ? "drain" : "clock");
}

const W = 390;
const TAU = Math.PI * 2;
const VIOLET = "#A070FF";
const GOLD = "#FFE84A";
const BLUE = "#4C8CFF";
/** The far wall's top edge, view units. */
const WALL_TOP = 10;
/** The wall's height off the court's far edge, below its targets. */
const SILL = 8;

/* ------------------------------------------------------------------ the camera */

const cams = new Map<string, RallyCourtCam>();
/** The signed view: the court's near edge 376 of 390 wide and its far edge 304, on a view `h` units tall. */
export function rallyTableCam(worldW: number, worldH: number, h: number): RallyCourtCam {
  const id = `${worldW}x${worldH}x${h.toFixed(2)}`;
  let cam = cams.get(id);
  if (cam) return cam;
  const yF = 44 + RALLY_WALL;
  const near = 376 / worldW;
  const far = 304 / worldW;
  const L = worldH - yF;
  const D0 = (L * far) / (near - far);
  const f = near * D0;
  const nearS = h * 0.982;
  const Hc = (nearS - h * 0.0955) / (near - far);
  cam = { W: worldW, yF, yN: worldH, bw: W, bh: h, f, D0, Hc, horizon: nearS - Hc * near };
  if (cams.size > 24) cams.clear();
  cams.set(id, cam);
  return cam;
}

export interface View {
  cam: RallyCourtCam;
  h: number;
  /** The far edge and the paddle's line on screen. */
  foot: number;
  at: (x: number, y: number) => { x: number; y: number; s: number };
}

/** The two lines across the court, as shares of its length. A live match has its own halfway line instead. */
const SERVICE_LINES: readonly (readonly [number, string])[] = [[0.362, "#E0A8FF"], [0.7, "#A8BCFF"]];

/** Pixels of the court's grid, world px: 14 across. */
const cellOf = (cam: RallyCourtCam) => (cam.W - 2 * RALLY_WALL) / 14;

/* ------------------------------------------------------------------ the table (it never moves) */

export function table(pass: PixelPass, v: View, lines: readonly (readonly [number, string])[] = SERVICE_LINES): void {
  const { cam, h, foot, at } = v;
  pass.still(`table-${cam.W}-${cam.yN}-${h.toFixed(1)}${lines === SERVICE_LINES ? "" : `-${lines.length}`}`, (c) => {
    // The dark stands: long steps falling towards the court on both sides.
    c.fillStyle = wash(c, 0, 0, 0, h, [[0, "#080622"], [0.06, "#0B092C"], [0.12, "#121042"], [0.3, "#141246"], [0.75, "#12133E"], [0.95, "#0E1134"], [1, "#060818"]]);
    c.fillRect(0, 0, W, h);
    for (const side of [-1, 1]) {
      const X = (x: number) => (side < 0 ? x : W - x);
      for (let i = 0; i < 18; i++) {
        const y = 60 + i * h * 0.057;
        const step: Point[] = [[X(-2), y], [X(26), y + 3], [X(58), y + 12], [X(58), y + 12 + h * 0.03], [X(26), y + 3 + h * 0.03], [X(-2), y + h * 0.03]];
        fillShape(c, step, i % 2 ? "rgba(90,70,200,0.16)" : "rgba(60,50,170,0.10)");
        c.strokeStyle = "rgba(6,6,26,0.55)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(X(-2), y);
        c.lineTo(X(26), y + 3);
        c.lineTo(X(58), y + 12);
        c.stroke();
      }
    }
    c.fillStyle = wash(c, W - 60, 0, W, 0, [[0, "rgba(150,30,150,0)"], [1, "rgba(150,30,150,0.05)"]]);
    c.fillRect(W - 60, 0, 60, h);

    // The court.
    const cell = cellOf(cam);
    const rows = Math.ceil((cam.yN - cam.yF) / cell);
    const L = (y: number) => at(RALLY_WALL, y);
    const R = (y: number) => at(cam.W - RALLY_WALL, y);
    const end = cam.yN + 14;
    c.save();
    c.beginPath();
    for (const p of [L(cam.yF), R(cam.yF), R(end), L(end)]) c.lineTo(p.x, p.y);
    c.closePath();
    c.fillStyle = wash(c, 34, 0, W - 34, 0, [[0, "#1C4C88"], [0.12, "#162C64"], [0.35, "#15164E"], [0.5, "#17124E"], [0.7, "#1D1048"], [0.88, "#2C1249"], [1, "#6A2882"]]);
    c.fill();
    c.clip();
    // Lighter in the middle of its length, darker at the near end.
    c.fillStyle = wash(c, 0, foot, 0, h, [[0, "rgba(10,6,40,0.18)"], [0.3, "rgba(40,30,130,0.10)"], [0.45, "rgba(60,50,180,0.12)"], [0.58, "rgba(12,14,46,0.34)"], [0.7, "rgba(8,14,40,0.58)"], [1, "rgba(6,16,42,0.66)"]]);
    c.fillRect(0, 0, W, h);
    halo(c, W / 2, h * 0.38, 160, "#5434E8", 0.44);
    for (let r = 0; r <= rows; r++) {
      for (let i = 0; i < 14; i++) {
        const n = (i * 73 + r * 151 + i * r * 31) % 17;
        const tint = n < 5 ? `rgba(4,4,28,${(0.1 + n * 0.04).toFixed(2)})` : n > 13 ? "rgba(90,80,220,0.10)" : null;
        if (!tint) continue;
        const [a, b, d, e] = [at(RALLY_WALL + i * cell, cam.yF + r * cell), at(RALLY_WALL + (i + 1) * cell, cam.yF + r * cell), at(RALLY_WALL + (i + 1) * cell, cam.yF + (r + 1) * cell), at(RALLY_WALL + i * cell, cam.yF + (r + 1) * cell)];
        fillShape(c, [[a.x, a.y], [b.x, b.y], [d.x, d.y], [e.x, e.y]], tint);
      }
    }
    // The rails' light on the floor, brightest against them.
    for (const [side, ink] of [[0, "#18D8F0"], [1, "#FF38C8"]] as const) {
      for (let i = 0; i < 12; i++) {
        const reach = 4 + (i * i) / 2.3;
        const k = side ? -1 : 1;
        const [a, b] = side ? [R(cam.yF), R(end)] : [L(cam.yF), L(end)];
        fillShape(c, [[a.x, a.y], [a.x + k * reach * 0.8, a.y], [b.x + k * reach * 0.95, b.y], [b.x, b.y]], inkAt(ink, 0.066));
      }
    }
    ditherWash(c, pass.grid, 0.07);
    c.lineWidth = 2;
    const across = wash(c, 30, 0, W - 30, 0, [[0, "rgba(70,200,240,0.5)"], [0.25, "rgba(70,130,230,0.26)"], [0.5, "rgba(110,90,240,0.24)"], [0.75, "rgba(160,70,210,0.26)"], [1, "rgba(240,80,210,0.48)"]]);
    c.strokeStyle = across;
    c.beginPath();
    for (let i = 1; i < 14; i++) {
      const a = at(RALLY_WALL + i * cell, cam.yF);
      const b = at(RALLY_WALL + i * cell, end);
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
    }
    c.stroke();
    for (let r = 1; r <= rows; r++) {
      const y = Math.round(at(0, cam.yF + r * cell).y / 2) * 2;
      c.fillStyle = across;
      c.fillRect(0, y - 1, W, 2);
    }
    for (const [k, ink] of lines) {
      const y = Math.round(at(0, cam.yF + (cam.yN - cam.yF) * k).y / 2) * 2;
      c.fillStyle = inkAt(ink, 0.2);
      c.fillRect(0, y - 3, W, 6);
      c.fillStyle = inkMix(ink, "#FFFFFF", 0.45);
      c.fillRect(0, y - 1, W, 2);
    }
    c.restore();

    // The far wall: dark plates, one a lane, between two lit rails.
    const wl = at(0, cam.yF).x;
    const wr = at(cam.W, cam.yF).x;
    c.fillStyle = wash(c, 0, WALL_TOP - 4, 0, foot, [[0, "#5A34B0"], [0.3, "#472E88"], [1, "#372656"]]);
    c.fillRect(wl + 4, WALL_TOP - 4, wr - wl - 8, foot - WALL_TOP + 4);
    c.fillStyle = "rgba(10,6,34,0.5)";
    for (let i = 0; i <= 14; i++) c.fillRect(Math.round((at(RALLY_WALL + i * cell, cam.yF).x - 1) / 2) * 2, WALL_TOP, 2, foot - WALL_TOP - SILL);
    const lane = (cam.W - 2 * RALLY_WALL) / RALLY_LANES;
    for (let i = 0; i < RALLY_LANES; i++) {
      const a = at(RALLY_WALL + i * lane, cam.yF).x + 3;
      const b = at(RALLY_WALL + (i + 1) * lane, cam.yF).x - 3;
      c.fillStyle = "rgba(12,8,36,0.62)";
      c.fillRect(a, WALL_TOP, b - a, foot - WALL_TOP - SILL);
      c.fillStyle = "rgba(150,110,240,0.35)";
      c.fillRect(a, WALL_TOP, b - a, 2);
    }
    c.fillStyle = "#8C5CF4";
    c.fillRect(wl + 4, 3, wr - wl - 8, 6);
    c.fillStyle = "#FBC8FF";
    c.fillRect(wl + 4, 5, wr - wl - 8, 2);
    // The sill: a row of lamps running cyan to pink, over the court's bright far edge.
    for (let i = 0; i < 11; i++) {
      const x = wl + 8 + ((wr - wl - 16) / 11) * i;
      c.fillStyle = inkMix(i < 5 ? "#5CC8FF" : VIOLET, i < 5 ? VIOLET : "#FF5CC4", i < 5 ? i / 5 : (i - 5) / 5);
      c.fillRect(x, foot - 6, (wr - wl - 16) / 11 - 5, 4);
    }
    c.fillStyle = wash(c, wl, 0, wr, 0, [[0, "#A8F0FF"], [0.35, "#E8C8FF"], [0.7, "#FFB0FF"], [1, "#FFC0F0"]]);
    c.fillRect(wl + 6, foot - 1, wr - wl - 12, 2);

    // The side rails, outside the walls the balls bounce off, with their dark joints.
    for (const side of [0, 1]) {
      const k = side ? 1 : -1;
      const ink = side ? "#FF3CC8" : "#2CFAFF";
      const edge = side ? "#FF9CF4" : "#A8FFFF";
      const a = side ? R(cam.yF) : L(cam.yF);
      const b = side ? R(cam.yN) : L(cam.yN);
      const fa = a.x - k;
      const nb = b.x - k;
      for (let i = 5; i > 0; i--) fillShape(c, [[fa + k * 4, a.y - 8], [fa + k * (8 + i * 4), a.y - 6], [nb + k * (12 + i * 7), b.y], [nb, b.y]], inkAt(ink, side ? 0.032 : 0.045));
      fillShape(c, [[fa, a.y], [fa + k * 2, a.y - 10], [fa + k * 8, a.y - 9], [nb + k * 13, b.y], [nb + k * 11, b.y], [nb, b.y + 14]], ink);
      c.strokeStyle = edge;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(fa + k * 7, a.y - 10);
      c.lineTo(nb + k * 12, b.y - 2);
      c.moveTo(fa + k * 2, a.y);
      c.lineTo(nb + k * 3, b.y);
      c.stroke();
      for (let y = cam.yF + 100; y < cam.yN - 20; y += 60) {
        const p = side ? at(cam.W - RALLY_WALL, y) : at(RALLY_WALL, y);
        const x = p.x + k * 5 - k;
        fillShape(c, [[x - 4, p.y - 7], [x + 2, p.y - 3], [x + 4, p.y + 7], [x - 2, p.y + 3]], side ? "rgba(70,10,70,0.75)" : "rgba(10,50,90,0.75)");
      }
    }
  });
}

/* ------------------------------------------------------------------ the far wall's targets */

interface Lamp {
  x0: number;
  x1: number;
  ink: string;
  deep: string;
  /** 1 just struck, fading to 0. */
  hit: number;
  /** A finish is open. */
  lit: boolean;
}

/** The light a target throws down the court. */
function spill(c: Ctx, v: View, left: number, w: number, ink: string, strength: number, reach: number): void {
  const { cam, at, foot } = v;
  const a = at(left, cam.yF);
  const b = at(left + w, cam.yF);
  const d = at(left + w, cam.yF + reach);
  const e = at(left, cam.yF + reach);
  c.save();
  c.globalCompositeOperation = "lighter";
  fillShape(c, [[a.x, foot + 1], [b.x, foot + 1], [d.x, d.y], [e.x, e.y]], wash(c, 0, foot, 0, d.y, [[0, inkAt(ink, strength)], [0.4, inkAt(ink, strength * 0.5)], [1, inkAt(ink, 0)]]));
  c.restore();
}

/** A finish: a flat panel of square rings. */
function panel(c: Ctx, v: View, l: Lamp): void {
  const y0 = WALL_TOP;
  const y1 = v.foot - SILL;
  const { x0, x1 } = l;
  const w = x1 - x0;
  const bright = inkMix(l.ink, "#FFFFFF", Math.max(l.hit, l.lit ? 0.35 : 0));
  const box = (inset: number, ink: string) => {
    c.fillStyle = ink;
    c.fillRect(x0 + inset, y0 + inset, w - inset * 2, y1 - y0 - inset * 2);
  };
  const t = Math.max(2, Math.round(Math.min(8, w * 0.14) / 2) * 2);
  if (l.lit || l.hit > 0) halo(c, (x0 + x1) / 2, (y0 + y1) / 2, 30 + w * 0.6, l.ink, 0.35 + l.hit * 0.5);
  box(0, inkMix(l.ink, "#FFFFFF", 0.6));
  box(2, bright);
  box(4, inkMix(l.deep, l.ink, l.hit * 0.8 + (l.lit ? 0.2 : 0)));
  box(4 + t, bright);
  box(4 + t * 2, l.hit > 0.4 ? "#FFFFFF" : inkMix(l.deep, "#000820", 0.2));
  // A line of reflected light on the inside of the lower bevel.
  c.fillStyle = inkMix(l.ink, "#FFFFFF", 0.55);
  c.fillRect(x0 + 4, y1 - 5, w - 8, 1);
  c.fillRect(x0 - 1, y1, w + 2, 2);
}

/** A setup: flat rings on a plate. */
function pad(c: Ctx, v: View, l: Lamp): void {
  const y0 = WALL_TOP + 2;
  const y1 = v.foot - SILL;
  const w = l.x1 - l.x0;
  const cx = (l.x0 + l.x1) / 2;
  const cy = (y0 + y1) / 2 - 1;
  c.fillStyle = inkMix("#4E1658", "#FF5CE4", l.hit);
  c.fillRect(l.x0, y0, w, y1 - y0);
  c.fillStyle = inkMix("#7A2A84", "#FFFFFF", l.hit * 0.5);
  c.fillRect(l.x0, y0, w, 2);
  c.fillStyle = "#FF8CF0";
  c.fillRect(l.x0 - 1, y1 - 2, w + 2, 2);
  // Never under nothing: on a phone turned on its side the far wall is a few px tall, and a ring under 0 threw.
  const r = Math.max(0, Math.min(w / 2, (y1 - y0) / 2 - 3));
  if (l.hit > 0) halo(c, cx, cy, 44, "#FF50E0", l.hit * 0.8);
  for (const [k, ink] of [[1, inkMix(l.ink, "#FFFFFF", l.hit)], [0.7, inkMix("#C432B4", "#FF9CF4", l.hit)], [0.5, inkMix("#FF60F0", "#FFFFFF", l.hit)], [0.26, "#FFFFFF"]] as const) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(cx, cy, r * k, 0, TAU);
    c.fill();
  }
  if (l.hit > 0.15) rays(c, cx, cy, r, l.hit, "#FF7CEC");
}

function rays(c: Ctx, x: number, y: number, r: number, hit: number, ink: string): void {
  for (let i = 0; i < 5; i++) {
    const a = 0.32 + (i * (Math.PI - 0.64)) / 4;
    const len = 12 + 8 * hit;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const base = r + 1;
    fillShape(c, [[x + dx * base - dy * 3, y + dy * base + dx * 3], [x + dx * (base + len), y + dy * (base + len)], [x + dx * base + dy * 3, y + dy * base - dx * 3]], i % 2 ? inkAt("#FFFFFF", hit) : inkAt(ink, hit));
  }
}

function farWall(c: Ctx, v: View, s: RallyState, hits: Hit[], dim: number): void {
  const a = s.atk!;
  const { cam, at } = v;
  const open = rallyAttackLit(s);
  const x = (n: number) => at(n, cam.yF).x;
  const age = (kind: Hit["kind"], test: (h: Hit) => boolean) => Math.max(0, ...hits.filter((h) => h.kind === kind && test(h)).map((h) => 1 - (s.tick - h.tick) / 26));
  const blink = open && !reducedMotion() ? 0.7 + 0.3 * Math.sin(s.tick / 7) : 1;
  c.save();
  c.globalAlpha = dim;
  for (const [left, w, ink, deep, reach] of [[a.standard, a.lv.standardW, "#46F4FF", "#144C5A", 120], [a.difficult, a.lv.difficultW, "#FFF04A", "#5C4A14", 84]] as const) {
    spill(c, v, left, w, ink === "#FFF04A" ? "#FFB83C" : "#2CB0FF", open ? 0.95 * blink : 0.62, reach * (open ? 1.5 : 1));
    // A corner target lights the rail beside it.
    for (const side of [0, 1]) {
      if (side ? left + w < cam.W - 60 : left > 60) continue;
      const p = at(side ? cam.W - RALLY_WALL : RALLY_WALL, cam.yF);
      const q = at(side ? cam.W - RALLY_WALL : RALLY_WALL, cam.yF + 96);
      const k = side ? 1 : -1;
      fillShape(c, [[p.x, p.y], [p.x + k * 2, p.y - 9], [p.x + k * 7, p.y - 8], [q.x + k * 8, q.y + 5], [q.x + k, q.y - 6]], ink === "#FFF04A" ? "#FFF48C" : "#A0FBFF");
    }
    panel(c, v, { x0: x(left), x1: x(left + w), ink, deep, hit: age("finish", (h) => h.wx + 12 >= left && h.wx - 12 <= left + w), lit: open && blink > 0.72 });
  }
  for (const spot of s.live ?? []) {
    const left = rallyTargetLeft(s.spots ?? [], spot);
    const hit = age("setup", (h) => h.wx === left);
    spill(c, v, left, RALLY_TARGET_W, "#FF3CE0", 0.42 + hit * 0.5, 52);
    pad(c, v, { x0: x(left), x1: x(left + RALLY_TARGET_W), ink: "#FF62EE", deep: "#4E1658", hit, lit: false });
  }
  c.restore();
}

/* ------------------------------------------------------------------ what stands and moves on the court */

const ringAt = (c: Ctx, x: number, y: number, r: number, ink: string) => {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, Math.max(0.5, r), 0, TAU);
  c.fill();
};

/** A bumper of the sim's radius, with its four small markers. `warm` is how hard it was just struck. */
function bumper(c: Ctx, v: View, x: number, y: number, warm: number, dim: number): void {
  const p = v.at(x, y);
  const r = RALLY_BUMPER_R * p.s + 1.5;
  c.save();
  c.globalAlpha = dim;
  halo(c, p.x, p.y, 34 + warm * 26, "#28D8FF", 0.30 + warm * 0.6);
  c.fillStyle = "rgba(4,6,34,0.7)";
  c.beginPath();
  c.ellipse(p.x, p.y + 6, r + 1, r, 0, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(50,130,220,0.8)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(p.x, p.y + 5, r, 0.35, Math.PI - 0.35);
  c.stroke();
  for (const [k, ink] of [[1, inkMix("#8CFFFF", "#FFFFFF", warm)], [0.86, inkMix("#2CD8E4", "#FFFFFF", warm * 0.8)], [0.7, "#0C4A7C"], [0.6, inkMix("#3CC8E8", "#FFFFFF", warm * 0.8)], [0.46, "#103C78"], [0.38, inkMix("#4CA0F4", "#FFFFFF", warm)]] as const) ringAt(c, p.x, p.y, r * k, ink);
  ringAt(c, p.x - 1, p.y - 1.5, r * 0.18, "#D8F4FF");
  const m = r + 6 + warm * 3;
  c.strokeStyle = inkAt("#4CB4F0", 0.6);
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    c.moveTo(p.x + dx * m - dy * 3, p.y + dy * m + dx * 3);
    c.lineTo(p.x + dx * (m + 3), p.y + dy * (m + 3));
    c.lineTo(p.x + dx * m + dy * 3, p.y + dy * m - dx * 3);
  }
  c.stroke();
  c.restore();
}

export interface Paint {
  core: string;
  light: string;
  ink: string;
  deep: string;
}
const BLUE_BALL: Paint = { core: "#FFFFFF", light: "#A4E8FF", ink: "#4C9CFF", deep: "#1C3CA8" };
const GOLD_BALL: Paint = { core: "#FFFFF0", light: "#FFF88C", ink: "#FFE024", deep: "#C87C10" };

/** rallyRev 18: a lit gold ball burns white. */
const LIT_BALL: Paint = { core: "#FFFFFF", light: "#FFFFFF", ink: "#FFF6CC", deep: "#E89A18" };

/** How close to the paddle (share of the court) a gold ball is when its way back is drawn. */
const AIM_NEAR = 0.42;
/**
 * rallyRev 18: where a gold ball about to be returned would go from a paddle held where it is now, as points up the court (world
 * px): off the paddle at the angle the sim gives its contact point, mirrored by the side walls, and ending at a bumper in its
 * way or at the far wall. Empty when the ball is far off or the paddle would miss it.
 */
export function rallyAimPath(s: RallyState, g: RallyBall): { x: number; y: number }[] {
  const line = rallyPaddleY(s) - RALLY_V16_BALL_R;
  const y = g.y / 256;
  if (g.vy <= 0 || y >= line || line - y > (line - RALLY_HUD_H) * AIM_NEAR) return [];
  const lo = RALLY_WALL + RALLY_V16_BALL_R;
  const span = rallyWorldW(s) - 2 * lo;
  const fold = (x: number) => {
    const k = (((x - lo) % (2 * span)) + 2 * span) % (2 * span);
    return lo + (k > span ? 2 * span - k : k);
  };
  const x0 = fold(g.x / 256 + ((line - y) * g.vx) / g.vy);
  const half = Math.trunc(rallyPaddleWOf(s) / 2);
  const off = x0 - s.paddleX;
  if (Math.abs(off) > half + RALLY_V16_BALL_R) return [];
  const r = (Math.max(-half, Math.min(half, off)) / half) * (RALLY_ATTACK_TUNING.steer / 256);
  const lean = r / Math.sqrt(1 - r * r);
  const top = RALLY_HUD_H + RALLY_WALL + RALLY_V16_BALL_R;
  const blocks = [s.bumper, s.bumper2].filter((b, i) => b && s.tick >= rallyBumperFromTick(s, i as 0 | 1));
  const out: { x: number; y: number }[] = [];
  for (let d = 0; line - d > top; d += 6) {
    const p = { x: fold(x0 + d * lean), y: line - d };
    out.push(p);
    if (blocks.some((b) => Math.hypot(b!.x - p.x, b!.y - p.y) < RALLY_BUMPER_R + RALLY_V16_BALL_R)) return out;
  }
  out.push({ x: fold(x0 + (line - top) * lean), y: top });
  return out;
}

/** The way back, in faint dots that grow towards the paddle, with a small bar where it meets the far wall. */
function aim(c: Ctx, v: View, path: readonly { x: number; y: number }[], ink: string): void {
  if (path.length < 2) return;
  for (let i = 2; i < path.length - 1; i += 3) {
    const p = v.at(path[i]!.x, path[i]!.y);
    c.fillStyle = inkAt(ink, 0.62);
    c.beginPath();
    c.arc(p.x, p.y, 2.4 * p.s + 0.6, 0, TAU);
    c.fill();
  }
  const e = v.at(path.at(-1)!.x, path.at(-1)!.y);
  c.fillStyle = inkAt(ink, 0.9);
  c.fillRect(e.x - RALLY_V16_BALL_R * e.s, e.y - 1.5, 2 * RALLY_V16_BALL_R * e.s, 3);
}

export function trail(c: Ctx, v: View, path: readonly { x: number; y: number }[], paint: Paint): void {
  const n = path.length;
  if (n < 3) return;
  const pts = path.map((p) => v.at(p.x, p.y));
  for (let i = Math.max(0, n - 10); i < n - 1; i += 3) halo(c, pts[i]!.x, pts[i]!.y, 26, paint.ink, 0.26 * (i / n));
  for (let i = 1; i < n; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < 0.2) continue;
    const [nx, ny] = [-(b.y - a.y) / d, (b.x - a.x) / d];
    const k = i / n;
    const wa = 2 + (RALLY_V16_BALL_R * a.s - 2) * ((i - 1) / n);
    const wb = 2 + (RALLY_V16_BALL_R * b.s - 2) * k;
    // Each piece overlaps the next by half a pixel, so the wedge has no seams.
    const [ex, ey] = [((b.x - a.x) / d) * 0.6, ((b.y - a.y) / d) * 0.6];
    fillShape(c, [[a.x + nx * wa, a.y + ny * wa], [b.x + ex + nx * wb, b.y + ey + ny * wb], [b.x + ex - nx * wb, b.y + ey - ny * wb], [a.x - nx * wa, a.y - ny * wa]], inkAt(inkMix(paint.ink, paint.core, 0.08 + 0.92 * k ** 1.4), 0.08 + 0.92 * k ** 1.2));
  }
}

export function ball(c: Ctx, v: View, x: number, y: number, paint: Paint, spin: number, turn: number, lit: boolean): void {
  const p = v.at(x, y);
  const r = RALLY_V16_BALL_R * p.s + 1.2;
  halo(c, p.x, p.y, 40, paint.ink, 0.55);
  c.fillStyle = "rgba(4,4,28,0.62)";
  c.beginPath();
  c.ellipse(p.x, p.y + r * 0.72, r * 0.94, r * 0.62, 0, 0, TAU);
  c.fill();
  if (lit) ringAt(c, p.x, p.y, r + 2, "#FFFFFF");
  ringAt(c, p.x, p.y, r, inkMix(paint.ink, paint.deep, 0.3));
  ringAt(c, p.x - r * 0.06, p.y - r * 0.08, r * 0.88, paint.ink);
  ringAt(c, p.x - r * 0.14, p.y - r * 0.18, r * 0.68, paint.light);
  ringAt(c, p.x - r * 0.2, p.y - r * 0.24, r * 0.44, paint.core);
  if (spin === 0) return;
  // Spin: a dark seam rolling round the ball, and two curls of light the way it turns.
  const way = spin > 0 ? 1 : -1;
  const a = turn * way * 0.42;
  c.lineWidth = 2;
  c.strokeStyle = inkAt(paint.deep, 0.9);
  c.beginPath();
  c.arc(p.x + Math.cos(a) * r * 0.55, p.y + Math.sin(a) * r * 0.55, r * 0.75, a + Math.PI - 0.9, a + Math.PI + 0.9);
  c.stroke();
  c.strokeStyle = inkAt("#FFFFFF", 0.85);
  for (const k of [0, Math.PI]) {
    c.beginPath();
    c.arc(p.x, p.y, r + 4, a + k, a + k + 0.95);
    c.stroke();
  }
}

export interface PaddleLook {
  hue: string;
  low: string;
  mark: string;
  /** Its height on screen, px. */
  ph: number;
}
const MY_PADDLE: PaddleLook = { hue: "#2CECF4", low: "#0E6A66", mark: "#1CD0E0", ph: 18 };

/** The paddle over the sim's box: `gold` for a win, `struck` 1 to 0 after a return. */
export function paddle(c: Ctx, v: View, x: number, w: number, y: number, struck: number, gold: number, look: PaddleLook = MY_PADDLE): void {
  const a = v.at(x - w / 2, y);
  const b = v.at(x + w / 2, y);
  const { ph } = look;
  const ink = inkMix(look.hue, "#FFC81E", gold);
  const wide = b.x - a.x;
  const y0 = a.y - 1;
  const bar = (dx: number, dy: number, dw: number, dh: number, fill: string | CanvasGradient, r = dh / 2) => {
    c.fillStyle = fill;
    c.beginPath();
    if (typeof c.roundRect === "function") c.roundRect(a.x + dx, y0 + dy, dw, dh, Math.min(r, dw / 2));
    else c.rect(a.x + dx, y0 + dy, dw, dh);
    c.fill();
  };
  c.save();
  c.globalCompositeOperation = "lighter";
  const light = inkAt(ink, 0.074 + struck * 0.08);
  for (let i = 1; i < 6; i += 2) bar(-i * 5, -i * 4, wide + i * 10, ph + i * 8, light);
  c.restore();
  bar(0, 8, wide, ph, inkAt(inkMix(look.low, "#6A4A08", gold), 0.85));
  bar(0, 0, wide, ph, wash(c, 0, y0, 0, y0 + ph, [
    [0, "#FFFFFF"],
    [0.25, inkMix(ink, "#FFFFFF", 0.75 + struck * 0.25)],
    [0.72, inkMix(ink, "#FFFFFF", struck)],
    [1, inkMix(ink, look.low, 0.38)],
  ]));
  const band = Math.min(10, wide * 0.1);
  c.fillStyle = inkMix(look.mark, "#F0A010", gold);
  for (const bx of [a.x + band, a.x + wide - band - 4]) c.fillRect(bx, y0, 4, ph);
}

/* ------------------------------------------------------------------ what a frame remembers (on this canvas) */

interface Hit {
  kind: "wall" | "bumper" | "paddle" | "setup" | "finish" | "missed" | "lost";
  tick: number;
  /** World px. */
  x: number;
  y: number;
  /** The struck target's left edge, or the ball's x. */
  wx: number;
  ink: string;
}
interface Seen {
  x: number;
  y: number;
  vx: number;
  path: { x: number; y: number }[];
}
interface Memo {
  tick: number;
  balls: Map<number, Seen>;
  hits: Hit[];
  returns: number;
  bounces: number;
  lives: number;
  /** Where the last blue ball crossed the near edge. */
  out: { x: number; y: number };
}
const memos = new WeakMap<object, Memo>();
const TRAIL = 24;

function remember(ctx: object, s: RallyState): Memo {
  let m = memos.get(ctx);
  const back = (s.relaunch ?? 0) > s.tick;
  const balls: [number, { x: number; y: number; vx: number }][] = [...(back ? [] : [[-1, s] as [number, RallyState]]), ...s.golds.map((g) => [g.id ?? 0, g] as [number, typeof g])];
  if (!m || s.tick < m.tick || s.tick - m.tick > 90) {
    memos.set(ctx, (m = { tick: s.tick, balls: new Map(), hits: [], returns: s.hits + s.goldHits, bounces: s.bounces ?? 0, lives: s.lives ?? 0, out: { x: s.x / 256, y: s.y / 256 } }));
    for (const [id, b] of balls) m.balls.set(id, { x: b.x / 256, y: b.y / 256, vx: b.vx, path: [] });
  }
  if (s.tick === m.tick) return m;
  const add = (kind: Hit["kind"], x: number, y: number, ink: string, wx = x) => m.hits.push({ kind, tick: s.tick, x, y, wx, ink });
  const lineY = rallyPaddleY(s);
  const next = new Map<number, Seen>();
  for (const [id, b] of balls) {
    const x = b.x / 256;
    const y = b.y / 256;
    const was = m.balls.get(id);
    // A new ball, or the same one served again: its trail starts afresh.
    const path = was && Math.abs(y - was.y) < 90 && Math.abs(x - was.x) < 90 ? was.path : [];
    path.push({ x, y });
    while (path.length > TRAIL) path.shift();
    if (was && was.vx * b.vx < 0) {
      const ink = id < 0 ? "#30D8FF" : GOLD;
      if (x < RALLY_WALL + RALLY_V16_BALL_R + 9) add("wall", RALLY_WALL, y, ink);
      else if (x > rallyWorldW(s) - RALLY_WALL - RALLY_V16_BALL_R - 9) add("wall", rallyWorldW(s) - RALLY_WALL, y, id < 0 ? "#FF50D8" : GOLD);
    }
    if (s.hits + s.goldHits > m.returns && was && y > lineY - 90 && y < lineY && was.y > lineY - 60) add("paddle", x, lineY, id < 0 ? "#7CE8FF" : GOLD);
    next.set(id, { x, y, vx: b.vx, path });
  }
  if ((s.bounces ?? 0) > m.bounces) {
    const at = s.bumped === 1 ? s.bumper2 : s.bumper;
    if (at) add("bumper", at.x, at.y, "#48E8FF", s.bumped ?? 0);
  }
  if (s.placeAt && s.placeAt > m.tick && s.placeAt <= s.tick) {
    const kind = s.placeKind;
    const top = 44 + RALLY_WALL;
    if (kind === RALLY_KIND_STANDARD || kind === RALLY_KIND_DIFFICULT) add("finish", s.placeX ?? 0, top, kind === RALLY_KIND_STANDARD ? "#46F4FF" : GOLD);
    else if (kind === RALLY_KIND_MISSED) add("missed", s.placeX ?? 0, top, "#8C84C8");
    if (s.struckTick === s.placeAt) add("setup", s.placeX ?? 0, top, "#FF62EE", s.struckLeft);
  }
  if ((s.lives ?? 0) < m.lives) {
    const was = m.balls.get(-1);
    m.out = { x: was?.x ?? s.x / 256, y: rallyWorldH(s) };
    add("lost", m.out.x, m.out.y, BLUE);
  }
  Object.assign(m, { tick: s.tick, balls: next, returns: s.hits + s.goldHits, bounces: s.bounces ?? 0, lives: s.lives ?? 0, hits: m.hits.filter((h) => s.tick - h.tick < 40) });
  return m;
}

/** A strike's burst of light. */
const flare = Array.from({ length: 20 }, (_, i) => {
  const a = (i / 20) * TAU;
  const d = i % 2 ? 0.45 : 0.85 + ((i * 7) % 5) * 0.09;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d };
});

function burst(c: Ctx, v: View, h: Hit, age: number): void {
  const still = reducedMotion();
  const k = age / 22;
  if (k >= 1 || h.kind === "setup") return;
  const p = v.at(h.x, h.y);
  const big = h.kind === "finish" ? 2.1 : h.kind === "lost" ? 1.8 : h.kind === "wall" ? 1.6 : 0.95;
  if (h.kind === "bumper") {
    c.strokeStyle = inkAt("#B0FFFF", 0.8 * (1 - k));
    c.lineWidth = 2;
    c.beginPath();
    c.arc(p.x, p.y, 14 + (still ? 10 : 26 * ease(k)), 0, TAU);
    c.stroke();
    return;
  }
  if (h.kind === "missed") {
    halo(c, p.x, p.y, 26, h.ink, 0.5 * (1 - k));
    return;
  }
  halo(c, p.x, p.y, 52 * big, h.ink, 0.95 * (1 - k * k));
  if (h.kind === "wall") ringAt(c, p.x, p.y, (still ? 26 : 12 + 32 * ease(k)) * big, inkAt(h.ink, 0.3 * (1 - k)));
  c.strokeStyle = inkAt(inkMix(h.ink, "#FFFFFF", 0.4), 0.95 * (1 - k));
  c.lineWidth = 2;
  c.beginPath();
  c.arc(p.x, p.y, (still ? 26 : 12 + 32 * ease(k)) * big, 0, TAU);
  c.stroke();
  const r = 13 * big * (still ? 1 : 1 - ease(k) * 0.6);
  c.fillStyle = "#FFFFFF";
  c.globalAlpha = 1 - k;
  c.beginPath();
  for (const point of flare) c.lineTo(p.x + point.x * r, p.y + point.y * r);
  c.closePath();
  c.fill();
  if (!still)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + h.tick;
      const d = (16 + (i % 2 ? 24 : 33) * ease(k)) * big;
      c.fillStyle = i % 2 ? "#FFFFFF" : h.ink;
      c.fillRect(p.x + Math.cos(a) * d - 1, p.y + Math.sin(a) * d + k * k * 14 - 1, 3, 3);
    }
  c.globalAlpha = 1;
}

/** The blue balls left, top left. */
function lives(c: Ctx, left: number, of: number, unit: number): void {
  if (!livesOnCanvas(left)) return;
  const n = Math.max(left, of);
  // Clear of the far wall, which starts 47 px in: Easy's four stand closer.
  const k = n > 3 ? 0.8 : 1;
  for (let i = 0; i < n; i++) {
    const { x, y } = livesSlot(i, { unit, size: (10 * k) / unit, gap: (n > 3 ? 1 : 2) / unit });
    if (i < left) {
      halo(c, x, y, 13 * k, BLUE, 0.85);
      ringAt(c, x, y, 5 * k, "#7CB8FF");
      ringAt(c, x - 0.6, y - 0.6, 3.3 * k, "#F0FCFF");
    } else {
      ringAt(c, x, y, 4.8 * k, "#3A3470");
      ringAt(c, x, y, 2.4 * k, "#0C0A2C");
    }
  }
}

/* ------------------------------------------------------------------ the finishes (neon, over the pixels) */

interface Scene {
  v: View;
  s: RallyState;
  g: number;
  /** The court's corners as the finish's frame draws them: far left, far right, near right, near left. */
  frame: [Point, Point, Point, Point];
  /** The paddle's middle on its line. */
  px: number;
  py: number;
  /** The last finish's place on the far wall; where the last ball went out. */
  tx: number;
  ty: number;
  ox: number;
}

function sceneOf(v: View, s: RallyState, m: Memo, g: number): Scene {
  const { cam, at } = v;
  const line = rallyPaddleY(s);
  const near = line + 4;
  const p = at(s.paddleX, line);
  const scored = s.placeKind === RALLY_KIND_STANDARD || s.placeKind === RALLY_KIND_DIFFICULT;
  const target = scored ? s.placeX! : s.atk!.difficult + s.atk!.lv.difficultW / 2;
  const pt = (x: number, y: number): Point => {
    const q = at(x, y);
    return [q.x, q.y];
  };
  return {
    v,
    s,
    g,
    frame: [pt(RALLY_WALL, cam.yF), pt(cam.W - RALLY_WALL, cam.yF), pt(cam.W - RALLY_WALL, near), pt(RALLY_WALL, near)],
    px: p.x,
    py: p.y,
    tx: at(target, cam.yF).x,
    ty: (WALL_TOP + v.foot - SILL) / 2,
    ox: Math.max(16, Math.min(W - 16, at(s.dead ? m.out.x : s.x / 256, cam.yN).x)),
  };
}
const line = (c: Ctx, ink: string, alpha: number, w: number, pts: readonly Point[], k = 1) => {
  if (k <= 0) return;
  neon(c, ink, alpha, w, () => {
    let left = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]), 0) * k;
    c.moveTo(pts[0]![0], pts[0]![1]);
    for (let i = 1; i < pts.length && left > 0; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const part = Math.min(1, left / Math.max(0.01, d));
      c.lineTo(a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part);
      left -= d;
    }
  });
};
/** The gold ball's last way: off the paddle, off a side wall, into the wall's target. */
function way(n: Scene): Point[] {
  const right = n.tx >= W / 2;
  const at = n.v.at(right ? n.v.cam.W - RALLY_WALL : RALLY_WALL, n.v.cam.yF + (n.v.cam.yN - n.v.cam.yF) * 0.33);
  return [[n.px, n.py], [at.x, at.y], [n.tx, n.ty]];
}

/** Under the balls and paddle, on the pixels: the floor's gold tiles. */
function winFloor(c: Ctx, n: Scene, e: SignedEnd): void {
  const { cam, at } = n.v;
  const t = e.ms;
  const cell = cellOf(cam);
  const rows = 19;
  for (let r = 0; r < rows; r++) {
    // They light from the paddle up, and go out the same way.
    const up = 1 - r / rows;
    const on = from(t, 560 + up * 700, 860 + up * 1100) * (1 - from(t, 2050 + up * 620, 2500 + up * 760));
    if (on <= 0) continue;
    const y0 = cam.yF + (3.4 + r * 1.02) * cell;
    const ink = r % 3 === 0 ? "#FF8A2C" : "#FFD23C";
    for (let i = 0; i < 14; i++) {
      const edge = Math.abs(i - 6.5) / 6.5;
      const a = on * Math.max(0, 1 - edge * Math.max(0, 1.4 - on * 1.5)) * (0.74 + ((i * 5 + r * 3) % 4) * 0.07);
      if (a <= 0.02) continue;
      const [p, q, u, w] = [at(RALLY_WALL + i * cell + 3, y0 + 4), at(RALLY_WALL + (i + 1) * cell - 3, y0 + 4), at(RALLY_WALL + (i + 1) * cell - 3, y0 + cell * 0.88), at(RALLY_WALL + i * cell + 3, y0 + cell * 0.88)];
      fillShape(c, [[p.x, p.y], [q.x, q.y], [u.x, u.y], [w.x, w.y]], inkAt(ink, a));
    }
  }
}

function winNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const { frame, tx, ty } = n;
  const path = way(n);
  const settle = 1 - 0.1 * from(t, 2300, 3000);
  // Bars of light in off the rails.
  const bars = from(t, 640, 1300) * (1 - from(t, 2600, 3150));
  if (bars > 0)
    for (let i = 0; i < 14; i++) {
      const y = n.v.cam.yF + (0.12 + i * 0.062) * (n.v.cam.yN - n.v.cam.yF);
      const [a, b] = [n.v.at(RALLY_WALL, y), n.v.at(n.v.cam.W - RALLY_WALL, y)];
      const len = 52 * bars;
      const ink = i % 2 ? "#FF6CD8" : "#FFE88C";
      for (const [x, k] of [[a.x, 1], [b.x, -1]] as const) line(c, ink, bars * 0.7, 2.4, [[x, a.y - 6], [x + k * len, a.y + 5]]);
    }
  // The court's frame, drawn on from the near end.
  const draw = from(t, 120, 900);
  const [fl, fr, nr, nl] = frame;
  for (const [grow, w] of [[0, 3.2], [4, 1.6]] as const) {
    const pts: Point[][] = [
      [[W / 2, nr[1] + grow], [nr[0] + grow, nr[1] + grow], [fr[0] + grow, fr[1] - grow], [W / 2, fr[1] - grow]],
      [[W / 2, nl[1] + grow], [nl[0] - grow, nl[1] + grow], [fl[0] - grow, fl[1] - grow], [W / 2, fl[1] - grow]],
    ];
    for (const side of pts) line(c, "#FFC83C", 0.95 * settle + 0.05, w, side, draw);
  }
  // The arcs in front of the paddle.
  const arcs = from(t, 260, 620);
  if (arcs > 0)
    for (const r of [72, 95, 118]) neon(c, "#FFC83C", arcs * 0.8, 1.6, () => c.ellipse(W / 2, nr[1], r, r, 0, Math.PI, TAU));
  // The wave up the court.
  for (const at of [700, 950, 1250]) {
    const k = from(t, at, at + 1500);
    if (k > 0 && k < 1) neon(c, "#FFE050", 0.75 * (1 - k), 1.8, () => c.ellipse(W / 2, nr[1], 16 + 170 * ease(k), 30 + 420 * ease(k), 0, Math.PI, TAU));
  }
  // The shot: a beam off the paddle to the target, then the line it leaves.
  const shot = from(t, 520, 1500) ** 0.8;
  const beam = from(t, 520, 900) * (1 - from(t, 2150, 2850));
  if (beam > 0) {
    c.save();
    c.globalCompositeOperation = "lighter";
    line(c, "#FFC22E", beam * 0.8, 17, path, shot);
    line(c, "#FFF2B0", beam * 0.8, 7, path, shot);
    c.restore();
  }
  line(c, "#FFD23C", 1, 3, path, shot);
  line(c, "#FFD23C", from(t, 150, 420), 3, [[tx, ty], [fl[0], fl[1] - 1]], from(t, 150, 520));
  for (let i = 0; i < 7; i++) {
    const k = Math.min(1, shot * 1.05 - i * 0.09);
    if (k <= 0 || beam <= 0) continue;
    const seg = k < 0.62 ? k / 0.62 : (k - 0.62) / 0.38;
    const [a, b] = k < 0.62 ? [path[0]!, path[1]!] : [path[1]!, path[2]!];
    star(c, a[0] + (b[0] - a[0]) * seg, a[1] + (b[1] - a[1]) * seg, 34 - i * 2, "#FFE88C", beam);
  }
  // The target.
  const pop = from(t, 0, 420);
  halo(c, tx, ty, 100, "#FFD23C", 0.95 * pop * (0.65 + 0.35 * (1 - from(t, 1400, 2400))));
  const k = from(t, 220, 1500);
  if (k > 0 && k < 1) {
    ring(c, "#FFE050", 1 - k, 2.4, tx, ty, 30 + 100 * ease(k));
    c.fillStyle = "#FFE87C";
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * TAU;
      const [r0, r1] = [34 + 20 * ease(k), 44 + ((i * 5) % 7) * 7 * (1 - k)];
      c.globalAlpha = (1 - k) * 0.8;
      fillShape(c, [[tx + Math.cos(a - 0.03) * r0, ty + Math.sin(a - 0.03) * r0], [tx + Math.cos(a) * (r0 + r1), ty + Math.sin(a) * (r0 + r1)], [tx + Math.cos(a + 0.03) * r0, ty + Math.sin(a + 0.03) * r0]], "#FFE87C");
    }
    c.globalAlpha = 1;
  }
  fireball(c, tx, ty, 40 * ease(pop), 1 - from(t, 1000, 1700), 0.3);
  if (pop > 0) {
    ring(c, "#FFD23C", pop, 1.6, tx, ty, 28);
    ring(c, "#FFD23C", pop * 0.8, 1.2, tx, ty, 38);
    neon(c, "#FFD23C", pop * 0.8, 1.2, () => {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        c.moveTo(tx + Math.cos(a) * 28, ty + Math.sin(a) * 28);
        c.lineTo(tx + Math.cos(a) * 38, ty + Math.sin(a) * 38);
      }
    });
    // The panel burns gold to the end.
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [r, ink, a] of [[36, "#FFB52E", 0.4], [27, "#FFD23C", 0.75], [15, "#FFF4A0", 0.9]] as const) {
      c.globalAlpha = a * pop;
      c.fillStyle = ink;
      c.beginPath();
      c.arc(tx, ty, r, 0, TAU);
      c.fill();
    }
    c.restore();
    star(c, tx, ty, 50, "#FFE87C", pop);
  }
}

/** The near end's cracks, from where the last ball went out: each a set of steps up the court. */
const CRACKS: readonly (readonly Point[])[] = [
  [[-6, -70], [14, -128], [-10, -220], [4, -262], [-34, -330], [-18, -390], [-60, -432], [-98, -470]],
  [[-32, -40], [-56, -96], [-108, -124], [-128, -176], [-158, -214], [-196, -246]],
  [[-80, -26], [-128, -58], [-176, -84], [-230, -118]],
  [[34, -52], [44, -116], [78, -178], [92, -250], [134, -300], [156, -366], [170, -420]],
  [[60, -30], [98, -92], [152, -112], [210, -150]],
  [[-110, -4], [-170, -18], [-260, -10]],
  [[96, -6], [150, -22], [240, -14]],
];
function drainNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const x = n.ox;
  const y = n.v.at(0, n.v.cam.yN).y + 6;
  const [fl, fr, nr, nl] = n.frame;
  // The shock runs up the court in chevrons.
  const wave = from(t, 160, 900) * (1 - from(t, 2100, 2900));
  if (wave > 0) {
    const reach = from(t, 160, 1000) * 1.3;
    const deep = 84 * n.v.at(0, n.v.cam.yF).s * from(t, 160, 900);
    // Two sets at two speeds, so they close on one another and part.
    for (const [count, ink, speed, first] of [[8, "#38D8FF", 3.1, 0], [8, "#B060FF", 1.7, 0.4]] as const)
      for (let i = 0; i < count; i++) {
        const k = ((i + first + from(t, 160, 2900) * speed) / count) % 1;
        const wy = nr[1] - (nr[1] - fr[1]) * k;
        const half = (fr[0] - fl[0]) / 2 + ((nr[0] - nl[0]) / 2 - (fr[0] - fl[0]) / 2) * ((wy - fr[1]) / (nr[1] - fr[1]));
        const far = 1 - Math.max(0, Math.min(1, (k - reach) * 3));
        line(c, ink, wave * far * Math.min(1, k * 8, (1 - k) * 8) * (0.62 + ((i * 3) % 4) * 0.12), 1.7, [[W / 2 - half, wy], [W / 2, wy + deep], [W / 2 + half, wy]]);
      }
  }
  // The rails light to the far end.
  const up = from(t, 820, 2300);
  for (const [a, b] of [[nl, fl], [nr, fr]] as const) {
    for (const d of [0, 5]) line(c, "#38E8FF", 0.85, 1.6, [[a[0] + d, a[1]], [b[0] + d, b[1]]], up);
    if (up > 0 && up < 1) star(c, a[0] + (b[0] - a[0]) * up, a[1] + (b[1] - a[1]) * up, 22, "#80F0FF", 1);
  }
  line(c, "#38E8FF", 0.95 * from(t, 500, 900), 2, [[nl[0], nl[1] - 4], [x, y - 2], [nr[0], nr[1] - 4]]);
  // The bumpers ring out.
  for (const [i, b] of [n.s.bumper, n.s.bumper2].entries()) {
    if (!b || n.s.tick < rallyBumperFromTick(n.s, i as 0 | 1)) continue;
    const p = n.v.at(b.x, b.y);
    halo(c, p.x, p.y, 46, "#38D8FF", 0.95 * from(t, 200, 600));
    const k = from(t, 640, 2400);
    if (k > 0) ring(c, "#38D8FF", 0.95 * (1 - from(t, 2450, 3000)), 2.2, p.x, p.y, 18 + 100 * k);
  }
  // Cracks and the web.
  const open = from(t, 480, 1950);
  for (const [i, steps] of CRACKS.entries()) line(c, "#38E8FF", 0.95, i < 2 || i === 3 ? 1.8 : 1.4, [[x, y], ...steps.map(([dx, dy]): Point => [x + dx, y + dy * (n.v.h / 792)])], from(open, i * 0.06, 0.7 + i * 0.05));
  const web = from(t, 120, 520);
  if (web > 0) {
    for (const r of [16, 31, 46, 62]) neon(c, "#38E8FF", 0.85 * web, 1.3, () => c.arc(x, y, r * ease(web), Math.PI, TAU));
    neon(c, "#38E8FF", 0.75 * web, 1.1, () => {
      for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * 62 * web, y + Math.sin(a) * 62 * web);
      }
    });
  }
  // The burst.
  const blow = from(t, 220, 760) * (1 - from(t, 1400, 2000));
  if (blow > 0) {
    halo(c, x, y, 130, "#38D8FF", 0.9 * blow);
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 26) * Math.PI + 0.06;
      const len = (50 + ((i * 37) % 11) * 9) * ease(blow);
      c.globalAlpha = blow * 0.85;
      fillShape(c, [[x + Math.cos(a - 0.05) * 12, y + Math.sin(a - 0.05) * 12], [x + Math.cos(a) * len, y + Math.sin(a) * len], [x + Math.cos(a + 0.05) * 12, y + Math.sin(a + 0.05) * 12]], i % 3 ? "#C8FAFF" : "#48D8FF");
    }
    c.globalAlpha = 1;
    fireball(c, x, y, 48 * ease(blow), blow, 0.2);
  }
  const k = from(t, 260, 1900);
  if (k > 0 && k < 1) ring(c, "#58E8FF", 1 - k, 2, x, y, 40 + 110 * ease(k));
  star(c, x, y, 40, "#A0F4FF", from(t, 100, 300) * (1 - 0.45 * from(t, 2000, 2800)));
}

function clockNeon(c: Ctx, n: Scene, e: SignedEnd): void {
  const t = e.ms;
  const [fl, fr, nr, nl] = n.frame;
  const run0 = from(t, 100, 2450);
  const down = 0.5 * run0 + 0.5 * run0 * run0 * (3 - 2 * run0);
  const foot = n.v.at(0, n.v.cam.yN).y;
  const yOf = (k: number) => fr[1] + (foot - 30 - fr[1]) * k;
  const wide = (y: number): [number, number] => {
    const k = (y - fr[1]) / (nr[1] - fr[1]);
    return [fl[0] + (nl[0] - fl[0]) * k, fr[0] + (nr[0] - fr[0]) * k];
  };
  // The scan leaves its lines behind it, far end to near.
  for (let i = 0; i < 15; i++) {
    const k = (i + 0.4) / 14.4;
    const y = yOf(k);
    const [a, b] = wide(y);
    line(c, "#A060FF", 0.95 * from(down, k - 0.01, k + 0.06), 2, [[a, y], [b, y]]);
  }
  halo(c, W / 2, yOf(0.42), 120, "#E838F0", 0.95 * from(t, 500, 1600) * (1 - from(t, 1900, 2650)));
  // Rings open from the middle of the court at one speed, one behind another.
  for (let i = 0; i < 4; i++) {
    const r = 0.14 * (t - 330 - i * 370);
    if (r > 0 && r < 205) neon(c, i % 2 ? "#38D8FF" : "#FF50A0", Math.min(1, r / 16) * (1 - 0.92 * from(r, 145, 205)), 2.2, () => c.ellipse(W / 2, yOf(0.42), r, r * 2 * (n.v.h / 792), 0, 0, TAU));
  }
  if (down > 0 && down < 1) {
    const y = yOf(down);
    const [a, b] = wide(y);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [th, al] of [[26, 0.28], [16, 0.35], [8, 0.4]] as const) fillShape(c, [[a - 24, y - th * 0.6], [W / 2, y - th * 0.3], [b + 24, y - th * 0.6], [b + 24, y + th * 0.6], [W / 2, y + th * 0.3], [a - 24, y + th * 0.6]], `rgba(80,190,255,${al})`);
    c.restore();
  }
  // The rails close in light, a spark at each end of the scan.
  const run = from(t, 380, 1800);
  for (const [a, b] of [[fl, nl], [fr, nr]] as const) {
    line(c, "#FF60E0", 0.9, 1.8, [a, b], run);
    if (run > 0 && run < 1) star(c, a[0] + (b[0] - a[0]) * run, a[1] + (b[1] - a[1]) * run, 24, "#FF90F0", 1);
  }
}

/** The paddle as the last ball breaks it: two pieces and a chip falling away. */
function brokenPaddle(c: Ctx, n: Scene, t: number): void {
  const w = rallyPaddleWOf(n.s) * n.v.at(0, rallyPaddleY(n.s)).s;
  const k = ease(from(t, 200, 700));
  const piece = (x: number, y: number, len: number, turn: number, ink: string) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.fillStyle = "rgba(14,106,102,0.85)";
    c.fillRect(-len / 2, 0, len, 13);
    c.fillStyle = wash(c, 0, -8, 0, 8, [[0, "#FFFFFF"], [0.4, inkMix(ink, "#FFFFFF", 0.5)], [1, ink]]);
    c.beginPath();
    if (typeof c.roundRect === "function") c.roundRect(-len / 2, -8, len, 16, 6);
    else c.rect(-len / 2, -8, len, 16);
    c.fill();
    c.restore();
  };
  const y = n.py + 8;
  piece(n.px - w * 0.36 - 10 * k, y + 16 * k, w * 0.42, -0.5 * k, "#2CECF4");
  piece(n.px + w * 0.3 + 6 * k, y + 14 * k, w * 0.4, 0.62 * k, "#2CECF4");
  piece(n.px + w * 0.06 + 4 * k, y - 4 * k, Math.max(8, w * 0.16), 0.1 * k, "#C8FFFF");
}

/* ------------------------------------------------------------------ the frame */

/** Rally's whole table for rallyRev 17 and 18, in the arena's box (CSS px). */
export function drawRallyTable(ctx: Ctx, s: RallyState, size: { width: number; height: number }): void {
  const scale = size.width / W;
  const h = size.height / scale;
  const cam = rallyTableCam(rallyWorldW(s), rallyWorldH(s), h);
  const at = (x: number, y: number) => courtAt(cam, x, y);
  const v: View = { cam, h, foot: at(0, cam.yF).y, at };
  const ended = s.dead || s.tick >= RALLY_RUN_TICKS || s.atk!.doneAt > 0;
  const memo = remember(ctx, s);
  const end = signedEnd(ctx, "rally", ended, s.tick, () => rallyOutcome(s), RALLY_FINISH_MS);
  const still = reducedMotion();
  const waiting = (s.relaunch ?? 0) > s.tick;

  noteHud({ label: "Finishes", value: String(s.atk!.standards + s.atk!.difficults), main: true });
  noteHud({ label: "Setups", value: String(s.atk!.setups) });
  ctx.save();
  ctx.scale(scale, scale);
  let n: Scene | null = null;
  pixelStage(ctx, "rally-table", W, h, 0.3, (pass) => {
    const { c, grid } = pass;
    table(pass, v);
    n = end ? sceneOf(v, s, memo, grid.g) : null;
    farWall(c, v, s, memo.hits, 1);
    if (n && end!.won) winFloor(c, n, end!);

    for (const [i, b] of [s.bumper, s.bumper2].entries()) {
      if (!b) continue;
      const until = rallyBumperFromTick(s, i as 0 | 1) - s.tick;
      if (until > 120) continue;
      if (until > 0) {
        // Two seconds' notice: its outline, closing in on its place.
        const p = at(b.x, b.y);
        const r = RALLY_BUMPER_R * p.s;
        c.strokeStyle = inkAt("#5CE8FF", still || Math.floor(until / 10) % 2 === 0 ? 0.9 : 0.35);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(p.x, p.y, r, 0, TAU);
        c.stroke();
        if (!still) {
          c.strokeStyle = inkAt("#5CE8FF", 0.4);
          c.beginPath();
          c.arc(p.x, p.y, r + (until / 120) * 26, 0, TAU);
          c.stroke();
        }
        continue;
      }
      const hit = memo.hits.filter((q) => q.kind === "bumper" && q.wx === i).at(-1);
      bumper(c, v, b.x, b.y, hit && !end ? Math.max(0, 1 - (s.tick - hit.tick) / 16) : 0, end?.won ? 1 - 0.5 * from(end.ms, 900, 1400) * (1 - from(end.ms, 2300, 2900)) : 1);
    }

    const short = still || arcadeReducedEffects();
    const tails = (id: number) => {
      const path = memo.balls.get(id)?.path ?? [];
      return short ? path.slice(-8) : path;
    };
    const drawn = [...s.golds.map((g) => ({ id: g.id ?? 0, x: g.x, y: g.y, paint: g.lit === 1 && s.atk!.rev ? LIT_BALL : GOLD_BALL, spin: g.spin ?? 0, lit: g.lit === 1 })), ...(waiting || s.dead ? [] : [{ id: -1, x: s.x, y: s.y, paint: BLUE_BALL, spin: s.spin ?? 0, lit: false }])];
    if (!end && s.atk!.rev) for (const g of s.golds) aim(c, v, rallyAimPath(s, g), g.lit ? "#FFFFFF" : "#FFE024");
    for (const b of drawn) trail(c, v, tails(b.id), b.paint);
    if (n && end!.cause === "drain") brokenPaddle(c, n, end!.ms);
    else {
      const hit = memo.hits.filter((q) => q.kind === "paddle").at(-1);
      paddle(c, v, s.paddleX, rallyPaddleWOf(s), rallyPaddleY(s), hit && !end ? Math.max(0, 1 - (s.tick - hit.tick) / 10) : 0, end?.won ? from(end.ms, 100, 500) : 0);
      if (!end) {
        const p = at(s.paddleX, rallyPaddleY(s));
        const mid = p.y + MY_PADDLE.ph / 2 - 1;
        c.save();
        c.strokeStyle = "#075575";
        c.lineWidth = 2.5;
        c.beginPath();
        for (const side of [-1, 1]) {
          const dx = side * rallyPaddleWOf(s) * p.s * 0.21;
          c.moveTo(p.x + dx, mid - 4);
          c.lineTo(p.x + dx + side * 5, mid);
          c.lineTo(p.x + dx, mid + 4);
        }
        c.stroke();
        c.fillStyle = "#075575";
        c.fillRect(p.x - 1.5, mid - 5, 3, 10);
        c.restore();
      }
    }
    for (const b of drawn) {
      if (end?.cause === "clock") {
        const p = at(b.x / 256, b.y / 256);
        halo(c, p.x, p.y, 46, "#FFE07C", 0.7 * from(end.ms, 500, 1200));
      }
      ball(c, v, b.x / 256, b.y / 256, b.paint, end ? 0 : b.spin, still ? 0 : s.tick, b.lit);
    }
    if (waiting && !ended) {
      // The next blue ball, held at the serve spot while a ring closes on it.
      const left = ((s.relaunch ?? 0) - s.tick) / RALLY_V13_RELAUNCH;
      const p = at(s.x / 256, s.y / 256);
      ball(c, v, s.x / 256, s.y / 256, BLUE_BALL, 0, 0, false);
      c.strokeStyle = "#A8E8FF";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(p.x, p.y, 14 + (still ? 6 : 26 * left), 0, TAU);
      c.stroke();
    }
    if (!end) for (const q of memo.hits) burst(c, v, q, s.tick - q.tick);
    lives(c, s.lives ?? 0, s.atk!.lv.lives, 1 / scale);
  });
  if (end && n) {
    if (end.won) winNeon(ctx, n, end);
    else if (end.cause === "drain") drainNeon(ctx, n, end);
    else clockNeon(ctx, n, end);
    boxDim(ctx, end, W, h);
    bankedSign(ctx, end, W, h, end.won ? 0.258 : 0.745);
  }
  ctx.restore();
}
