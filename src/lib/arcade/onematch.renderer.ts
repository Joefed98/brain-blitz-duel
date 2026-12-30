/**
 * One Match's art: the signed December 2026 look (PR 1003), iron bombs with brass throats and one burning match, on a
 * bench of charred wood with embers in its seams (Joe's settings, 27 Dec 2026). The pictures are rendered (scripts/onematch-art, public/onematch); fire, light
 * and words are drawn here in world px (390 across; `oneMatchView` puts the board and the match line in the play area).
 *
 * Display only: it reads the sim's state (lib/arcade/onematch.ts) and never writes to it.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import { scoreOutcome } from "@/lib/roundEnd/types";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { deviceLayer } from "./cache.renderer";
import { clamp01, easeStep, gameSheet, scatter, sheetsReady, softGlow, throwSparks, darkFoot, dimForBox, sinkFoot } from "./gameSheets.renderer";
import { HUD_PILL_FONT } from "./hudPill.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";
import {
  OM_BEAT,
  OM_DX,
  OM_DY,
  omBeatTicks,
  omFullLeft,
  omLoose,
  OM_LOOSE,
  OM_SLOW,
  omArms,
  omBombAt,
  omBombs,
  omBurnTicks,
  omChain,
  omTurned,
  oneMatchIsOver,
  oneMatchScore,
  oneMatchScoreParts,
  type OneMatchBoard,
  type OneMatchChain,
  type OneMatchState,
} from "./onematch";
import { omFirstHits, omMissedLink, type MissedLink } from "./onematchTrace";
import { OM_H, OM_W, oneMatchView, omProject, omScreenPoint, omSpan, omSquare, type OneMatchView } from "./onematchView";

export { oneMatchView } from "./onematchView";

/** The finishes' lengths (ms). */
export const ONE_MATCH_FINISH_MS = { win: 3_800, loss: 3_200 } as const;
/** 150 or more is the win (roundEnd/outcomes.data.ts). */
export const oneMatchOutcome = (s: OneMatchState): RoundOutcome => scoreOutcome(oneMatchScore(s), "short");

const GOLD = "#e2c07a";
const RED = "#ff5a72";
/** What the foot of the screen and the light behind a box go down to. */
const SHADOW = "12,5,2";
const EMBER = "#ff8a3a";
const FIRE = "255,138,43";
const WARM = "255,206,122";
const WHITE = "255,250,232";
const VIOLET = "168,139,255";
const DECK = "#140904";
const SPARKS = ["#fff2cf", "#ffd27a", "#ff9a3d"] as const;

const BOARDS = ["onematch/board-4x4", "onematch/board-5x5", "onematch/board-5x6", "onematch/board-5x7"] as const;
const PARTS = ["body", "arm-0", "arm-1", "arm-2", "arm-3", "loose", "slow", "scorch-0", "scorch-1", "scorch-2", "scorch-3", "match", "match-out"].map((n) => `onematch/${n}`);
/** Every picture the game draws (preloaded by its stage). */
export const ONE_MATCH_SHEETS: readonly string[] = ["onematch/deck", ...BOARDS, ...PARTS];
/** A part's picture covers this many metres. */
const PART_SPAN = 1.5;

/* ---- The ground and the board ---- */

function paintDeck(c: CanvasRenderingContext2D, left: number, top: number, right: number, bottom: number, cy: number): void {
  c.fillStyle = DECK;
  c.fillRect(left, top, right - left, bottom - top);
  const deck = gameSheet("onematch/deck");
  if (deck) {
    // 13 m across at 83 px a metre, whatever the board: the deck is one floor.
    const k = Math.max(1080 / deck.naturalWidth, (right - left) / deck.naturalWidth, (2 * Math.max(cy - top, bottom - cy)) / deck.naturalHeight);
    const w = deck.naturalWidth * k;
    const h = deck.naturalHeight * k;
    c.drawImage(deck, OM_W / 2 - w / 2, cy - h / 2, w, h);
  } else {
    c.strokeStyle = "#5a1c08";
    c.lineWidth = 3;
    c.beginPath();
    for (let x = OM_W / 2 - 1100; x < OM_W / 2 + 1100; x += 200) if (x > left && x < right) c.moveTo(x, top), c.lineTo(x, bottom);
    for (let y = cy - 1100; y < cy + 1100; y += 200) if (y > top && y < bottom) c.moveTo(left, y), c.lineTo(right, y);
    c.stroke();
  }
  const g = c.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, "rgba(10,4,1,0.3)");
  g.addColorStop(0.6, "rgba(10,4,1,0.12)");
  g.addColorStop(1, "rgba(10,4,1,0.74)");
  c.fillStyle = g;
  c.fillRect(left, top, right - left, bottom - top);
}

function paintBoard(c: CanvasRenderingContext2D, v: OneMatchView, w: number, h: number): void {
  const plate = gameSheet(`onematch/board-${w}x${h}`);
  if (plate) {
    const wide = OM_W;
    const tall = (plate.naturalHeight * wide) / plate.naturalWidth;
    c.drawImage(plate, v.cx - wide / 2, v.cy - tall / 2, wide, tall);
    return;
  }
  const at = (x: number, y: number) => omProject(v, x - w / 2, h / 2 - y);
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const p = at(x0, y0);
    const q = at(x1, y1);
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(q.x, q.y);
    c.stroke();
  };
  c.fillStyle = "#3a1d0e";
  c.beginPath();
  ([[-0.13, -0.13], [w + 0.13, -0.13], [w + 0.13, h + 0.13], [-0.13, h + 0.13]] as const).forEach(([x, y], n) => {
    const p = at(x, y);
    if (n) c.lineTo(p.x, p.y);
    else c.moveTo(p.x, p.y);
  });
  c.closePath();
  c.fill();
  c.strokeStyle = EMBER;
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = "#1a0b05";
  c.lineWidth = 1.5;
  for (let x = 0; x <= w; x++) line(x, 0, x, h);
  for (let y = 0; y <= h; y++) line(0, y, w, y);
}

/** The deck carried on past the play area (the arena scene; display only, painted once a size). */
export function oneMatchScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const box = view.boxTop ?? 0;
  paintDeck(ctx, view.left, view.top, view.right, Math.max(OM_H, view.bottom), oneMatchView(OM_W, (view.boxBottom ?? view.bottom) - box || OM_H, 5, 5).cy + box);
  darkFoot(ctx, view.left, view.right, Math.max(OM_H, view.bottom), 40, SHADOW);
}

/* ---- Bombs ---- */

function part(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, s: number, grow = 1): boolean {
  const img = gameSheet(`onematch/${name}`);
  if (!img) return false;
  const d = PART_SPAN * s * grow;
  ctx.drawImage(img, x - d / 2, y - d / 2, d, d);
  return true;
}

interface BombLook {
  arms: number;
  loose: boolean;
  slow: boolean;
  /** How far the loose bomb still has to swing round (quarter turns). */
  swing?: number;
  /** 0 to 1: lit, and about to go. */
  hot?: number;
  aim?: boolean;
  grow?: number;
  alpha?: number;
}

/** A bomb standing on the board: its table, the throat behind it, the ball, the throats beside and in front, the coil. */
export function drawOneMatchBomb(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: BombLook): void {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  const g = o.grow ?? 1;
  ctx.fillStyle = "rgba(8,3,0,0.6)";
  ctx.beginPath();
  ctx.ellipse(x + s * 0.03, y + s * 0.03, s * 0.42, s * 0.39, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.loose && !part(ctx, "loose", x, y, s, g)) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.44, s * 0.43, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const throat = (k: number) => {
    if (part(ctx, `arm-${k}`, x, y, s, g)) return;
    ctx.fillStyle = "#ffb070";
    ctx.beginPath();
    ctx.arc(x + OM_DX[k]! * s * 0.4, y + OM_DY[k]! * s * 0.4 - s * 0.06, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  };
  const swing = o.swing ?? 0;
  const throats = (behind: boolean) => {
    for (const k of behind ? [0] : [1, 3, 2]) if (o.arms & (1 << k)) throat(k);
  };
  const ball = () => {
    if (part(ctx, "body", x, y, s, g)) return;
    ctx.fillStyle = "#3a3a42";
    ctx.beginPath();
    ctx.arc(x, y - s * 0.07, s * 0.32 * g, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d9a441";
    ctx.beginPath();
    ctx.arc(x, y - s * 0.13, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
  };
  if (swing) {
    // Still swinging round on its table: the throats turn as one about the bomb's middle, under the ball.
    ctx.save();
    ctx.translate(x, y - s * 0.06);
    ctx.rotate((-swing * Math.PI) / 2);
    ctx.translate(-x, -(y - s * 0.06));
    throats(true);
    throats(false);
    ctx.restore();
    ball();
  } else {
    throats(true);
    ball();
    throats(false);
  }
  if (o.slow && !part(ctx, "slow", x, y, s, g)) {
    ctx.strokeStyle = `rgb(${VIOLET})`;
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.arc(x, y - s * 0.09, s * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const hot = o.hot ?? 0;
  if (hot > 0) {
    softGlow(ctx, x, y - s * 0.1, s * (0.5 + 0.35 * hot), o.slow ? VIOLET : FIRE, 0.35 + 0.6 * hot);
    softGlow(ctx, x + s * 0.12, y - s * 0.2, s * 0.22, WHITE, 0.5 + 0.5 * hot);
  }
  ctx.restore();
  if (o.aim) aimRing(ctx, x, y, s);
}

function aimRing(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  softGlow(ctx, x, y - s * 0.05, s * 0.85, FIRE, 0.5);
  ctx.save();
  ctx.strokeStyle = "#ffe3c2";
  ctx.shadowColor = `rgb(${FIRE})`;
  ctx.shadowBlur = 10;
  ctx.lineWidth = Math.max(2.5, s * 0.055);
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.48, s * 0.47, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawScorch(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, i: number, fresh: number): void {
  if (!part(ctx, `scorch-${i % 4}`, x, y, s)) {
    ctx.fillStyle = "#08060a";
    ctx.beginPath();
    ctx.arc(x, y, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  softGlow(ctx, x, y, s * 0.55, FIRE, 0.1 + 0.5 * fresh);
}

/** The glowing crack a blast leaves from one square to the next. */
function burntPath(ctx: CanvasRenderingContext2D, v: OneMatchView, a: { x: number; y: number }, b: { x: number; y: number }, seed: number, alpha: number): void {
  const n = 10;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const trace = () => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = (0.3 + ((len - 0.6) * i) / n) / len;
      const off = i && i < n ? 0.045 : 0;
      const p = omProject(v, a.x + (b.x - a.x) * t + (scatter(seed, i) - 0.5) * off, a.y + (b.y - a.y) * t + (scatter(seed, i + 40) - 0.5) * off);
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(255,90,20,0.3)";
  ctx.lineWidth = v.s * 0.1;
  trace();
  ctx.strokeStyle = "#ff9a72";
  ctx.lineWidth = Math.max(1.6, v.s * 0.032);
  trace();
  ctx.restore();
}

/** One sheath of a jet: widest near its throat, thinning to a point. */
function sheath(ctx: CanvasRenderingContext2D, len: number, r: number, wob: number, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.55);
  ctx.bezierCurveTo(len * 0.18, -r * 1.25, len * 0.5, -r * (0.95 + wob), len, 0);
  ctx.bezierCurveTo(len * 0.5, r * (0.95 - wob), len * 0.18, r * 1.25, 0, r * 0.55);
  ctx.quadraticCurveTo(-r * 0.5, 0, 0, -r * 0.55);
  ctx.fill();
}

/** A blast crossing the board: `u` 0 to 1 how far it has got, `fade` 1 to 0 as it dies. */
function drawJet(ctx: CanvasRenderingContext2D, v: OneMatchView, a: { x: number; y: number }, b: { x: number; y: number }, u: number, fade: number, seed: number, t: number): void {
  const p = omProject(v, a.x, a.y, 0.35);
  const q = omProject(v, b.x, b.y, 0.35);
  const all = Math.hypot(q.x - p.x, q.y - p.y);
  const from = v.s * 0.26;
  const len = Math.max(v.s * 0.2, (all - from) * u);
  const r = v.s * 0.2 * (0.55 + 0.45 * fade);
  const wob = Math.sin(t * 40 + seed) * 0.16;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
  ctx.translate(from, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = clamp01(fade);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, "rgba(255,150,60,0.95)");
  g.addColorStop(0.6, "rgba(255,120,36,0.75)");
  g.addColorStop(1, "rgba(255,90,20,0.12)");
  sheath(ctx, len, r * 1.45, wob, "rgba(255,110,30,0.2)");
  sheath(ctx, len, r, wob, g);
  sheath(ctx, len * 0.92, r * 0.6, -wob, "rgba(255,196,110,0.75)");
  sheath(ctx, len * 0.7, r * 0.3, wob, "rgba(255,248,224,0.95)");
  ctx.restore();
  const tip = omProject(v, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 0.35);
  softGlow(ctx, (p.x + tip.x) / 2, (p.y + tip.y) / 2, Math.max(v.s * 0.8, len * 0.7), FIRE, 0.28 * fade);
}

function drawBoom(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, age: number, seed: number, big: number): void {
  const t = age / 26;
  if (t >= 1) return;
  const k = 1 - t;
  softGlow(ctx, x, y - s * 0.15, s * (1.1 + 0.5 * t) * big, FIRE, 0.95 * k);
  softGlow(ctx, x, y - s * 0.15, s * (0.62 + 0.3 * t), WARM, k);
  softGlow(ctx, x, y - s * 0.15, s * (0.5 - 0.3 * t), WHITE, Math.min(1, 1.6 * k));
  throwSparks(ctx, x, y - s * 0.1, { n: 20, r: s * 1.35 * big, t: clamp01(age / 30), seed, colours: SPARKS, width: s * 0.03 });
}

/* ---- The match ---- */

/** A flame standing on `x`, `y`, `h` px tall. */
export function drawFlame(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, alpha = 1): void {
  if (alpha <= 0) return;
  const flick = 1 + 0.06 * Math.sin(t * 21) + 0.05 * Math.sin(t * 33 + 1);
  const lean = Math.sin(t * 7) * 0.05 + Math.sin(t * 17 + 2) * 0.025;
  softGlow(ctx, x, y - h * 0.4, h * 3, FIRE, 0.85 * alpha);
  softGlow(ctx, x, y - h * 0.35, h * 1.05, WARM, 0.5 * alpha);
  const layer = (w: number, tall: number, up: number, fill: string) => {
    const H = h * tall * flick;
    const W = h * w;
    const y0 = y - h * up;
    const dx = lean * H;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.bezierCurveTo(x - W * 1.25, y0 - H * 0.02, x - W * 1.05, y0 - H * 0.5, x + dx, y0 - H);
    ctx.bezierCurveTo(x + W * 1.05, y0 - H * 0.5, x + W * 1.25, y0 - H * 0.02, x, y0);
    ctx.fill();
  };
  ctx.save();
  ctx.globalAlpha *= alpha;
  layer(0.31, 1, -0.06, "#ff7a1e");
  layer(0.24, 0.8, -0.03, "#ffa640");
  layer(0.165, 0.56, 0, "#ffd591");
  layer(0.1, 0.36, 0.02, "#fff6e0");
  ctx.restore();
}

const HEAD_AT = 104 / 1000;
const STICK_M = 3.3;
/** The match with its head at `x`, `y`: `left` 0 to 1 of it still to burn, the wood cut to length. */
export function drawMatch(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: { left: number; t: number; lit: boolean; lean?: number; flame?: number; stem?: number }): void {
  const left = clamp01(o.left);
  const long = o.stem === undefined ? STICK_M * s * (0.18 + 0.82 * left) : o.stem * (0.52 + 0.48 * left);
  const img = gameSheet(o.lit ? "onematch/match" : "onematch/match-out");
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.lean ?? 0);
  if (img) {
    const px = img.naturalWidth / 0.62 / s;
    const top = img.naturalHeight * HEAD_AT;
    const rows = Math.min(img.naturalHeight, top + long * px);
    ctx.drawImage(img, 0, 0, img.naturalWidth, rows, -img.naturalWidth / px / 2, -top / px, img.naturalWidth / px, rows / px);
  } else {
    const w = s * 0.17;
    ctx.fillStyle = "#cda46c";
    ctx.fillRect(-w / 2, 0, w, long);
    ctx.fillStyle = "#0b0808";
    ctx.fillRect(-w / 2, 0, w, Math.min(long, s * 0.42));
  }
  ctx.restore();
  if (o.lit) {
    softGlow(ctx, x, y, s * 0.3, FIRE, 0.8);
    drawFlame(ctx, x, y + s * 0.06, s * (o.flame ?? 0.95), o.t);
  }
}

function drawSmoke(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, alpha: number): void {
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const u = (i / 12 + t * 0.16) % 1;
    const up = u * s * 3.1;
    ctx.globalAlpha = alpha * 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.15));
    ctx.fillStyle = "#c9b9a8";
    ctx.beginPath();
    ctx.arc(x + Math.sin(u * 7 + t * 0.9) * s * (0.06 + 0.2 * u), y - up, s * (0.06 + 0.24 * u), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---- Words and the match line ---- */

/** The board's own shout, shrunk to fit. */
function callout(ctx: CanvasRenderingContext2D, text: string, y: number, colour: string, age: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  let px = 44;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("fontStretch" in ctx) (ctx as unknown as { fontStretch: string }).fontStretch = "expanded";
  ctx.font = `900 ${px}px ${HUD_PILL_FONT}`;
  const wide = ctx.measureText(text).width;
  if (wide > 340) ctx.font = `900 ${(px = Math.max(20, (px * 340) / wide))}px ${HUD_PILL_FONT}`;
  const pop = 1 + 0.08 * (1 - easeStep(age, 0, 0.16));
  ctx.translate(OM_W / 2, y);
  ctx.scale(pop, pop);
  ctx.globalAlpha = alpha * easeStep(age, 0, 0.1);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(16,6,2,0.88)";
  ctx.lineWidth = px * 0.16;
  ctx.shadowColor = "rgba(8,2,0,0.8)";
  ctx.shadowBlur = 12;
  ctx.strokeText(text, 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function calloutY(v: OneMatchView, h: number): number {
  const top = omProject(v, 0, h / 2 + 0.15).y;
  // Over the board where the screen has the room, else where the match stood.
  const gap = top - v.top;
  return gap >= 64 ? top - Math.min(44, gap / 2) : Math.min(v.bar - 34, omProject(v, 0, -h / 2 - 0.15).y + 36);
}

function drawLine(ctx: CanvasRenderingContext2D, s: OneMatchState, v: OneMatchView, left: number, live: number | null): void {
  const share = Math.round(left * 100);
  const mark = omFullLeft(s) / omBurnTicks(s.level);
  const waiting = (s.rev ?? 1) >= 2 && (s.burn || s.out);
  noteHud({ label: "Match", value: `${share}%`, main: true, bar: left, gold: left >= mark });
  noteHud({ label: "Board", value: `${Math.min(s.boards.length, s.i + 1)} / ${s.boards.length}` });
  if (!hudInWorld() && !waiting) return;
  ctx.save();
  ctx.font = `800 15px ${HUD_PILL_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(8,2,0,0.9)";
  ctx.shadowBlur = 4;
  ctx.fillStyle = "#eef2ff";
  if (waiting) {
    ctx.textAlign = "center";
    const verb = hudInWorld() ? "Tap" : "Click";
    ctx.fillText(verb + (s.i + 1 === s.boards.length ? " to finish" : " for next board"), v.cx, v.bar);
    if (!hudInWorld()) {
      ctx.restore();
      return;
    }
  } else {
    ctx.fillText("Match", 24, v.bar);
    ctx.shadowBlur = 0;
    const x0 = 82;
    const wide = 284;
    const pill = (w: number) => {
      ctx.beginPath();
      ctx.roundRect(x0, v.bar - 5.5, w, 11, 5.5);
    };
    pill(wide);
    ctx.fillStyle = "#1c0d06";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = left > 0.25 ? "#ff9a3d" : "#ff5a34";
    ctx.beginPath();
    ctx.roundRect(x0, v.bar - 5.5, wide * left, 11, 5.5);
    ctx.fill();
    ctx.restore();
    pill(wide);
    ctx.strokeStyle = "#8a4a22";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // The score and the mark are the same fraction of the same 17 seconds.
    ctx.fillStyle = left >= mark ? "#3a2408" : GOLD;
    ctx.fillRect(x0 + wide * mark - 1.5, v.bar - 7, 3, 14);
  }
  const n = s.boards.length;
  for (let i = 0; i < n; i++) {
    const x = OM_W / 2 + (i - (n - 1) / 2) * 45;
    const done = s.done[i];
    const on = i === s.i;
    if (on) softGlow(ctx, x, v.pips, 28, FIRE, 0.5);
    ctx.beginPath();
    ctx.arc(x, v.pips, 17, 0, Math.PI * 2);
    ctx.fillStyle = "#1c0d06";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = on ? "#ffb066" : done && done.blown === done.of ? "#c79a48" : "#7a4a2a";
    ctx.stroke();
    const count = done ? done.blown : on ? live : null;
    if (count === null) continue;
    ctx.font = `800 15.5px ${HUD_PILL_FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = done && done.blown === done.of ? GOLD : "#eef2ff";
    ctx.fillText(String(count), x, v.pips + 0.5);
  }
  ctx.restore();
}

/* ---- A frame ---- */

interface Memory {
  board: number;
  turns: number;
  /** The tick the loose bomb last began to swing. */
  at: number;
}
const memories = new WeakMap<object, Memory>();
/** The quarter turns the loose bomb still has to swing (display only: the sim turned it at once). */
function swingLeft(ctx: CanvasRenderingContext2D, s: OneMatchState): number {
  let m = memories.get(ctx);
  if (!m || m.board !== s.i || s.tick < m.at) memories.set(ctx, (m = { board: s.i, turns: s.turns, at: s.tick - 99 }));
  if (m.turns !== s.turns) {
    m.turns = s.turns;
    m.at = s.tick;
  }
  return 1 - easeStep(s.tick - m.at, 0, 9);
}

export interface OneMatchDrawOptions {
  /** Seconds into the finish once the run is over. */
  end?: { outcome: RoundOutcome["result"]; s: number };
  /** The play area (CSS px); left out: the world itself. */
  size?: { width: number; height: number };
  still?: boolean;
}

function trace(ctx: CanvasRenderingContext2D, v: OneMatchView, board: OneMatchBoard, start: number, turns: number, miss?: MissedLink): void {
  const at = (i: number) => {
    const a = omSquare(board.w, board.h, i);
    return omProject(v, a.x, a.y, 0.15);
  };
  const ray = (i: number, j: number, failed: boolean) => {
    const p = at(i);
    const q = at(j);
    const angle = Math.atan2(q.y - p.y, q.x - p.x);
    const end = Math.hypot(q.x - p.x, q.y - p.y) - (failed ? 0.34 : 0.23) * q.s;
    const colour = failed ? "#ff9a9b" : "#fff3b8";
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(miss ? 0 : p.s * 0.33, 0);
    ctx.lineTo(end, 0);
    ctx.lineCap = "round";
    ctx.lineWidth = p.s * 0.105;
    ctx.strokeStyle = "#251205";
    ctx.stroke();
    ctx.lineWidth = p.s * 0.055;
    ctx.strokeStyle = colour;
    if (failed) ctx.setLineDash([p.s * 0.06, p.s * 0.1]);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, q.s * 0.38, q.s * 0.37, 0, 0, Math.PI * 2);
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(1.5, q.s * 0.04);
    ctx.stroke();
  };
  ctx.save();
  if (miss) {
    if (miss.from !== miss.stop) ray(miss.from, miss.stop, false);
    ray(miss.stop, miss.to, true);
    const p = at(miss.stop);
    const r = p.s * 0.16;
    ctx.translate(p.x, p.y);
    ctx.beginPath();
    ctx.moveTo(-r, -r);
    ctx.lineTo(r, r);
    ctx.moveTo(-r, r);
    ctx.lineTo(r, -r);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#351204";
    ctx.lineWidth = r * 0.86;
    ctx.stroke();
    ctx.strokeStyle = "#ff9a9b";
    ctx.lineWidth = r * 0.43;
    ctx.stroke();
  } else {
    for (const i of omFirstHits(board, start, turns)) ray(start, i, false);
  }
  ctx.restore();
}

/** A gap opens as the middle bomb goes. The next blast passes through it. */
export function drawOneMatchExample(
  ctx: CanvasRenderingContext2D, board: OneMatchBoard, start: number, now: number, turns: number, swing: number, turning: boolean,
): void {
  const v = oneMatchView(OM_W, OM_H, board.w, board.h);
  ctx.save();
  ctx.translate(0, -v.cy + 227);
  paintDeck(ctx, v.left, v.top, v.right, v.bottom, v.cy);
  paintBoard(ctx, v, board.w, board.h);
  const chain = now < 0 ? null : chainOf(board, start, turns);
  drawSquares(ctx, v, board, turns, { chain, now, t: now / 2, aim: chain ? -1 : turning ? omLoose(board) : start, swing, rise: 1, crackle: 0.85 });
  if (!chain && !turning) {
    trace(ctx, v, board, start, turns);
    const a = omSquare(board.w, board.h, start);
    const p = omProject(v, a.x, a.y);
    drawMatch(ctx, p.x - p.s * 0.13, p.y + p.s * 0.22, p.s, { left: 1, t: now / 2, lit: true, lean: 0.42, flame: 0.65 });
  }
  ctx.restore();
}

/** The squares of a board as its chain stands at beat `now` (Infinity: over). */
function drawSquares(ctx: CanvasRenderingContext2D, v: OneMatchView, board: OneMatchBoard, turns: number, o: { chain: OneMatchChain | null; now: number; t: number; aim: number; swing: number; rise: number; crackle: number }): void {
  const { w, h, cells } = board;
  const at = (i: number) => omSquare(w, h, i);
  const { chain, now } = o;
  const age = (i: number) => (chain && chain.when[i]! >= 0 ? (now - chain.when[i]!) * OM_BEAT : -1);
  const ended = !Number.isFinite(now);
  if (chain) {
    for (const shot of chain.shots) if (shot.to >= 0 && (ended || now - chain.when[shot.from]! > 1)) burntPath(ctx, v, at(shot.from), at(shot.to), shot.from * 7 + shot.dir, ended ? o.crackle : clamp01(now - chain.when[shot.from]! - 1) * o.crackle);
  }
  // Back row first, so a bomb stands in front of the one behind it.
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]!;
    if (!cell) continue;
    const { x, y } = at(i);
    const p = omProject(v, x, y);
    const a = ended ? (chain && chain.when[i]! >= 0 ? 999 : -1) : age(i);
    if (a >= 0) {
      drawScorch(ctx, p.x, p.y, p.s, i, ended ? 0 : clamp01(1 - a / 50));
      continue;
    }
    const loose = (cell & OM_LOOSE) !== 0;
    const slow = (cell & OM_SLOW) !== 0;
    const when = chain && !ended ? chain.when[i]! : -1;
    // Lit and waiting: a beat for a plain fuse, three for a slow one.
    const wait = when >= 0 ? clamp01(1 - (when - now) / (slow ? 3 : 1)) : 0;
    const rise = clamp01(o.rise * 1.7 - (0.7 * i) / cells.length);
    drawOneMatchBomb(ctx, p.x, p.y - (1 - rise) * 26, p.s, {
      arms: loose ? omTurned(omArms(cell), turns) : omArms(cell),
      loose,
      slow,
      ...(loose && o.swing > 0 ? { swing: o.swing } : {}),
      hot: wait * (slow ? 0.6 + 0.4 * Math.abs(Math.sin(o.t * 18)) : 1),
      aim: o.aim === i,
      alpha: rise,
    });
  }
  if (!chain || ended) return;
  for (const shot of chain.shots) {
    const dt = (now - chain.when[shot.from]!) * OM_BEAT;
    if (dt < 0 || dt > 26) continue;
    const a = at(shot.from);
    const b = shot.to >= 0 ? at(shot.to) : { x: a.x + OM_DX[shot.dir]! * 1.15, y: a.y - OM_DY[shot.dir]! * 1.15 };
    drawJet(ctx, v, a, b, 0.25 + 0.75 * easeStep(dt, 0, 13), dt < 14 ? 1 : 1 - (dt - 14) / 12, shot.from * 4 + shot.dir, o.t);
  }
  chain.when.forEach((when, i) => {
    const dt = (now - when) * OM_BEAT;
    if (when < 0 || dt < 0 || dt > 30) return;
    const { x, y } = at(i);
    const p = omProject(v, x, y);
    drawBoom(ctx, p.x, p.y, p.s, dt, i + when * 31, 1 + Math.min(0.35, when * 0.03));
  });
}

const chains = new WeakMap<OneMatchBoard, Map<number, OneMatchChain>>();
/** A finished board's chain, worked out once from the bomb that was lit. */
function chainOf(board: OneMatchBoard, start: number, turns: number): OneMatchChain | null {
  if (start < 0) return null;
  let known = chains.get(board);
  if (!known) chains.set(board, (known = new Map()));
  const key = start * 4 + turns;
  let chain = known.get(key);
  if (!chain) known.set(key, (chain = omChain(board, start, turns)));
  return chain;
}

const standing = (n: number): string => (n === 1 ? "1 left standing" : `${n} left standing`);

/** Draws one frame of the run, in the context's own CSS px. */
export function drawOneMatch(ctx: CanvasRenderingContext2D, s: OneMatchState, opts: OneMatchDrawOptions = {}): void {
  const over = oneMatchIsOver(s);
  const shown = Math.min(s.i, s.boards.length - 1);
  const board = s.boards[shown];
  if (!board) return;
  const size = opts.size ?? { width: OM_W, height: OM_H };
  const v = oneMatchView(size.width, size.height, board.w, board.h);
  const { w, h } = board;
  const t = s.tick / 60;
  ctx.save();
  ctx.translate(v.ox, v.oy);
  ctx.scale(v.k, v.k);
  const layer = (c: CanvasRenderingContext2D) => {
    paintDeck(c, v.left, v.top, v.right, v.bottom, v.cy);
    paintBoard(c, v, w, h);
  };
  if (over) {
    deviceLayer(ctx, `onematch:${w}x${h}:${sheetsReady(["onematch/deck", ...BOARDS])}`, layer);
    const end = opts.end ?? { outcome: oneMatchOutcome(s).result, s: 9 };
    drawEnd(ctx, s, v, board, end);
    if (!opts.still) dimForBox(ctx, v, end.s, ONE_MATCH_FINISH_MS[end.outcome], SHADOW);
    ctx.restore();
    return;
  }
  const burn = s.burn;
  const modern = (s.rev ?? 1) >= 2;
  const beatTicks = omBeatTicks(s);
  const now = burn ? burn.t / beatTicks : 0;
  if (burn && !opts.still) {
    // The deck jumps as each bomb goes, a little more the longer the chain runs.
    const beat = burn.t % beatTicks;
    const live = now <= burn.chain.beats + 1;
    const k = live ? Math.max(0, 1 - beat / 8) * Math.min(4, 1.2 + now * 0.22) : 0;
    ctx.translate((scatter(burn.t, 1) - 0.5) * 2 * k, (scatter(burn.t, 2) - 0.5) * 2 * k);
  }
  const aim = s.match ? omBombAt(board, s.match.a, s.match.b) : s.focus ?? -1;
  const left = s.left / omBurnTicks(s.level);
  const swing = opts.still ? 0 : swingLeft(ctx, s);
  const look = { chain: burn?.chain ?? null, now, t, aim, swing, rise: modern || opts.still ? 1 : s.age / 26, crackle: 0.85 };
  if (modern && !burn && swing === 0) {
    // While thinking, only the selection, flame and HUD move. Copy one settled board instead of
    // re-sampling up to 18 bodies, all their arms, shadows, coils and the turntable every frame.
    const key = `om:${w}x${h}:${board.cells.join(",")}:${s.turns}:${sheetsReady(ONE_MATCH_SHEETS)}`;
    deviceLayer(ctx, key, (c) => {
      layer(c);
      drawSquares(c, v, board, s.turns, { ...look, aim: -1 });
    });
    if (aim >= 0) {
      const a = omSquare(w, h, aim);
      const p = omProject(v, a.x, a.y);
      aimRing(ctx, p.x, p.y, p.s);
    }
  } else {
    deviceLayer(ctx, `onematch:${w}x${h}:${sheetsReady(["onematch/deck", ...BOARDS])}`, layer);
    drawSquares(ctx, v, board, s.turns, look);
  }
  if (modern && aim >= 0) trace(ctx, v, board, aim, s.turns);
  if (!burn && !s.out && s.miss && s.tick - s.miss.tick < 18) {
    const p = omScreenPoint(v, w, h, s.miss.a, s.miss.b);
    ctx.save();
    ctx.globalAlpha = 1 - (s.tick - s.miss.tick) / 18;
    ctx.strokeStyle = "#ff9a9b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.s * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  let live: number | null = null;
  if (burn) {
    live = burn.chain.when.reduce((n, q) => n + (q >= 0 && q <= now ? 1 : 0), 0);
    const since = burn.t - burn.chain.beats * beatTicks - 5;
    if (since > 0) {
      const all = burn.chain.count === omBombs(board);
      const miss = modern && !all ? omMissedLink(board, burn.chain) : null;
      if (miss) trace(ctx, v, board, -1, s.turns, miss);
      const text = all ? "Cleared!" : miss?.reason ?? standing(omBombs(board) - burn.chain.count);
      callout(ctx, text, calloutY(v, h), all ? GOLD : "#ff9a9b", opts.still ? 1 : since / 60, 1);
    }
  } else if (s.out > 0) {
    const rest = restPoint(v, h);
    if (calloutY(v, h) < v.cy) {
      drawMatch(ctx, rest.x, rest.y, rest.size, { left: 0, t, lit: false, stem: rest.stem });
      drawSmoke(ctx, rest.x, rest.y, v.s, t, 1);
    }
    callout(ctx, "Burned out", calloutY(v, h), RED, 1 - s.out / 45, 1);
  } else if (s.match) {
    const p = omScreenPoint(v, w, h, s.match.a, s.match.b);
    drawMatch(ctx, p.x, p.y, v.s, { left, t, lit: true, lean: -0.12, flame: 0.72 });
  } else {
    const rest = restPoint(v, h);
    const up = modern || opts.still ? 1 : easeStep(s.age, 0, 16);
    if (modern && (s.focus !== -1 || (s.age > 300 && s.age < 510))) {
      const verb = hudInWorld() ? "Tap" : "Click";
      const tip = s.focus === -1 ? verb + " to trace" : board.cells[s.focus!]! & OM_LOOSE ? "Drag to light" : verb + " again";
      ctx.save();
      ctx.fillStyle = "#fff3d8";
      ctx.shadowColor = "#160b00";
      ctx.shadowBlur = 4;
      ctx.font = `800 15px ${HUD_PILL_FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(tip, v.cx - 105, Math.min(v.bar - 24, rest.y - 8));
      ctx.restore();
    }
    drawMatch(ctx, rest.x, rest.y + (1 - up) * 150, rest.size, { left, t, lit: true, stem: rest.stem, flame: rest.flame });
  }
  sinkFoot(ctx, v.left, v.right, v.bottom, 54, SHADOW);
  drawLine(ctx, s, v, left, live);
  ctx.restore();
}

/** Where the match waits: under the board, its head clear of the edge. */
export function restPoint(v: OneMatchView, h: number) {
  const foot = omProject(v, 0, -h / 2 - 0.15).y;
  // Leave room for a visible stem and a clear gap above the bar even under a tall Expert board.
  const y = Math.min(foot + v.s * 1.15, v.bar - 43);
  const stem = v.bar - y - 13;
  const size = Math.min(v.s, stem * 1.35);
  return { x: v.cx, y, stem, size, flame: Math.min(0.95, (y - foot - 5) / size) };
}

function drawEnd(ctx: CanvasRenderingContext2D, s: OneMatchState, v: OneMatchView, board: OneMatchBoard, end: { outcome: RoundOutcome["result"]; s: number }): void {
  const last = s.done.at(-1);
  const e = end.s;
  const chain = last ? chainOf(board, last.start, last.turns) : null;
  const p = oneMatchScoreParts(s);
  const { w, h } = board;
  const rest = restPoint(v, h);
  if (end.outcome === "loss") {
    const dark = 0.42 * easeStep(e, 0.1, 0.9);
    drawSquares(ctx, v, board, last?.turns ?? 0, { chain, now: Infinity, t: e, aim: -1, swing: 0, rise: 1, crackle: 0.85 - 0.4 * easeStep(e, 0.6, 2) });
    ctx.fillStyle = `rgba(8,3,1,${dark})`;
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
    // The last match gutters out.
    const out = easeStep(e, 0.35, 0.5);
    if (calloutY(v, h) < v.cy) {
      drawMatch(ctx, rest.x, rest.y, rest.size, { left: 0.12, t: e, lit: out < 0.98, flame: rest.flame * (1 - out) + 0.05, stem: rest.stem });
      drawSmoke(ctx, rest.x, rest.y, v.s, e, out * (1 - 0.35 * easeStep(e, 2.2, 1)));
    }
    callout(ctx, last && last.blown < last.of ? standing(last.of - last.blown) : `${p.blown} of ${p.of} gone`, calloutY(v, h), RED, e, 1);
  } else {
    drawSquares(ctx, v, board, last?.turns ?? 0, { chain, now: Infinity, t: e, aim: -1, swing: 0, rise: 1, crackle: 0.9 });
    // A gold ring round every bomb that went, in the order they went.
    const beats = Math.max(1, chain?.beats ?? 1);
    chain?.when.forEach((when, i) => {
      if (when < 0) return;
      const on = easeStep(e, 0.15 + (1.1 * when) / beats, 0.22);
      if (on <= 0) return;
      const at = omSquare(w, h, i);
      const q = omProject(v, at.x, at.y);
      ctx.save();
      ctx.globalAlpha = on;
      softGlow(ctx, q.x, q.y, q.s * 0.7, "255,192,74", 0.4 + 0.5 * (1 - easeStep(e, 0.15 + (1.1 * when) / beats, 0.8)));
      ctx.strokeStyle = "#ffe3a1";
      ctx.lineWidth = q.s * 0.05;
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, q.s * 0.4 * (1.25 - 0.25 * on), q.s * 0.39 * (1.25 - 0.25 * on), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    // Fireworks over the smoking deck; the settled picture keeps the last three in the air.
    const FIRE_AT = [0.5, 0.95, 1.35, 1.8, 2.2, 2.6] as const;
    FIRE_AT.forEach((from, i) => {
      const life = i >= 3 ? 2.6 : 1.5;
      const u = Math.min((e - from) / life, i >= 3 ? 0.46 : 1);
      if (u <= 0 || u >= 1) return;
      const x = OM_W * ([0.3, 0.74, 0.46, 0.27, 0.73, 0.45][i] ?? 0.5);
      const y = v.cy + v.s * ([-1.7, -0.5, 1.4, -1.6, -0.2, 1.6][i] ?? 0);
      const red = i % 3 === 1;
      softGlow(ctx, x, y, v.s * 2.2, red ? "255,96,40" : "255,192,74", 0.7 * (1 - u));
      throwSparks(ctx, x, y, { n: 60, r: v.s * 1.9, t: u, seed: 90 + i, colours: red ? ["#ffe0c8", "#ff8a4a", "#ff5a2a"] : ["#fff4d8", "#ffd98a", "#ffb03a"], width: 2.4, fall: v.s * 0.5 });
    });
    if (calloutY(v, h) < v.cy) drawMatch(ctx, rest.x, rest.y, rest.size, { left: 0.62, t: e, lit: true, stem: rest.stem, flame: rest.flame });
    callout(ctx, last && last.blown === last.of ? "Cleared!" : `${p.blown} of ${p.of} gone`, calloutY(v, h), GOLD, e, 1);
  }
  drawLine(ctx, { ...s, i: s.boards.length - 1 }, v, last ? last.left / omBurnTicks(s.level) : 0, null);
}

/** The reveal's small board: what one board was, its winning bomb ringed and what the player's own match left standing. */
export function drawOneMatchReveal(ctx: CanvasRenderingContext2D, board: OneMatchBoard, wide: number, tall: number, o: { start: number; turns: number; mine: boolean; ring: number }): void {
  const span = omSpan(board.w, board.h);
  const s = Math.min(wide / span, tall / (board.h + 0.9));
  const v: OneMatchView = { k: 1, ox: 0, oy: 0, left: 0, top: 0, right: wide, bottom: tall, cx: wide / 2, cy: tall / 2 + s * 0.04, s, bar: tall, pips: tall };
  const plate = gameSheet(`onematch/board-${board.w}x${board.h}`);
  if (plate) {
    const pw = span * s;
    const ph = (plate.naturalHeight * pw) / plate.naturalWidth;
    ctx.drawImage(plate, v.cx - pw / 2, v.cy - ph / 2, pw, ph);
  } else paintBoard(ctx, v, board.w, board.h);
  const chain = o.mine ? chainOf(board, o.start, o.turns) : null;
  drawSquares(ctx, v, board, o.turns, { chain, now: Infinity, t: 0, aim: -1, swing: 0, rise: 1, crackle: 0.9 });
  const missed = chain && chain.count < omBombs(board) ? omMissedLink(board, chain) : null;
  if (missed) trace(ctx, v, board, -1, o.turns, missed);
  if (o.ring >= 0) {
    const at = omSquare(board.w, board.h, o.ring);
    const p = omProject(v, at.x, at.y);
    ctx.save();
    ctx.strokeStyle = "#ffd98a";
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.s * 0.47, p.s * 0.46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
