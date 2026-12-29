/**
 * Downhill's HUD over the world (display only): Joe's signed-off gallery (#724, round 5), drawn the same over the 3D view
 * and the 2D renderer. In world units (the sim's 390 × 720 box; the caller scales to the screen):
 *  - the slim strip at the top: GATES n/24 and GOLD n/10 pills (downhillRev 2: the adjusted TIME) at the left, the speed in KM/H at the right (the TILT
 *    button is the stage's own, beside it); the score is the app's frame's;
 *  - the lean bar above the bottom: the drag's lean as a gold dot on a slim track;
 *  - one hint chip under the strip while it helps (how to lean, push, tuck), and the gallery's gesture ghost under him
 *    while the push and tuck hints show: a finger ring that swipes down on the beat ("SWIPE DOWN"), and a ring held
 *    still whose gold rim fills ("HOLD STILL");
 *  - juice words over the snow where they happen (CLEAN, GOLD +3, PERFECT PUSH, LATE · HALF PUSH, CARVING · NO PUSH,
 *    TUCK, MISSED, POLE, FENCE), and the finishes' words (UNDER PAR on its dark plate, TIME in red).
 * Every word comes from the sim's state and its moments (pops), so a replay shows the same HUD.
 */
import { downhillBeat, downhillClock, downhillRace, downhillTime, downhillWorld, DH_BEAT, DH_GOLD, DH_GOLD_EACH, DH_LEAN_MAX, DOWNHILL_REV_V3, type DownhillState } from "./downhill";
import { downhillBestShown, downhillGap, downhillSplitGaps } from "./downhillBest";

export const DH_HUD_W = 390;
export const DH_HUD_H = 720;
/** Where the strip's right end stops (the stage's TILT button sits right of it). */
export const DH_HUD_TILT_W = 66;
/** The hint chip's middle (the gallery's: 132 px under the world's top on a 390-wide phone). */
export const DH_HUD_HINT_Y = 132;
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TEXT = "#F5F5F7";
const DIM = "#B5C6DD";
const GOLD = "#E2C07A";
const JUICE_GOLD = "#FFE08A";
const JUICE_DIM = "#C9D3EA";
const BAD = "#FF5C74";

/** Where a sim point (px, metres above the snow) lands on the HUD (world units), or null off screen. */
export type HudProject = (xPx: number, yPx: number, up: number) => { x: number; y: number } | null;

export interface HudFinish {
  /** 1 won (crossed the finish), 2 the buzzer. */
  ended: number;
  /** Seconds since the finish or the buzzer (display time). */
  t: number;
  /** Where the words go (world units): over the arch for TIME, under him for UNDER PAR. */
  x: number;
  y: number;
  underPar: boolean;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, stroke: string | null): void {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function spaced(ctx: CanvasRenderingContext2D, s: string, size: number, weight: number, spacing: number): number {
  ctx.font = `${weight} ${size}px ${FONT}`;
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${spacing}px`;
  return ctx.measureText(s).width;
}

/** The strip's small words, world px: 10 px on a 375 x 667 phone, where the HUD is drawn at 0.83. */
const SMALL = 12.2;

/** One strip pill: a small label and a bold value, in either order. Returns its width. */
function stripPill(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, value: string, valueColour: string, labelFirst: boolean, right = false): number {
  const lw = spaced(ctx, label, SMALL, 700, 0.66);
  const vw = spaced(ctx, value, 14, 800, 0);
  const w = 10 + lw + 5 + vw + 10;
  const x0 = right ? x - w : x;
  pill(ctx, x0, y, w, 26, "rgba(4,6,12,0.62)", "rgba(255,255,255,0.14)");
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const base = y + 17.5;
  const parts: [string, number, number, string, number][] = labelFirst ? [[label, SMALL, 700, DIM, 0.66], [value, 14, 800, valueColour, 0]] : [[value, 14, 800, valueColour, 0], [label, SMALL, 700, DIM, 0.66]];
  let cx = x0 + 10;
  for (const [s, size, weight, colour, sp] of parts) {
    const w2 = spaced(ctx, s, size, weight, sp);
    ctx.fillStyle = colour;
    ctx.fillText(s, cx, base);
    cx += w2 + 5;
  }
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = "0px";
  return w;
}

/** A juice word over the snow: italic, heavy, with a drop shadow. */
function juice(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, alpha: number, kind: "" | "au" | "dim" | "bad" | "plate" = ""): void {
  if (alpha <= 0.01) return;
  const size = kind === "dim" ? 16 : kind === "bad" ? 26 : kind === "plate" ? 24 : 20;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = `italic 900 ${size}px ${FONT}`;
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${size * 0.04}px`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(s).width;
  const cx = Math.max(w / 2 + 8, Math.min(DH_HUD_W - w / 2 - 8, x));
  if (kind === "plate") {
    const pw = w + 32;
    const ph = size + 13;
    ctx.fillStyle = "rgba(7,7,10,0.72)";
    ctx.beginPath();
    ctx.roundRect(cx - pw / 2, y - ph / 2, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(242,199,92,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillText(s, cx, y + 2);
  ctx.fillStyle = kind === "au" || kind === "plate" ? JUICE_GOLD : kind === "dim" ? JUICE_DIM : kind === "bad" ? BAD : TEXT;
  ctx.fillText(s, cx, y);
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = "0px";
  ctx.restore();
}

function hintChip(ctx: CanvasRenderingContext2D, s: string): void {
  const w = spaced(ctx, s, 12, 800, 0.72) + 20;
  pill(ctx, DH_HUD_W / 2 - w / 2, DH_HUD_HINT_Y - 13, w, 26, "rgba(4,6,12,0.55)", "rgba(255,255,255,0.14)");
  ctx.fillStyle = TEXT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, DH_HUD_W / 2 + 0.36, DH_HUD_HINT_Y + 0.5);
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = "0px";
}

/** The gesture ghost's label under its ring. */
function ghostLabel(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  spaced(ctx, s, 12, 800, 1.2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(4,6,12,0.7)";
  ctx.shadowBlur = 4;
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(s, x + 0.6, y + 1.5);
  ctx.fillStyle = TEXT;
  ctx.fillText(s, x + 0.6, y);
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = "0px";
  ctx.restore();
}

/** The finger: a white ring with a small point under it (the gallery's touch marker). */
function finger(ctx: CanvasRenderingContext2D, x: number, y: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  // A soft dark edge so the white reads on the 2D fallback's bright snow too.
  ctx.shadowColor = "rgba(4,6,12,0.55)";
  ctx.shadowBlur = 5;
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.arc(x, y, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = TEXT;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = TEXT;
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 22);
  ctx.lineTo(x + 7, y + 22);
  ctx.lineTo(x, y + 31);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The gesture ghost (the gallery's, display only): while the push hint shows, a finger at two thirds across swipes down
 * on each beat of the rings (SWIPE DOWN under it while it presses); while the tuck hint shows or in an early tuck, a
 * ring held still under him whose gold rim fills (HOLD STILL). Everything follows the sim's state, so a replay matches.
 */
export function drawDownhillGhost(ctx: CanvasRenderingContext2D, s: Readonly<DownhillState>, hint: string | null): void {
  if (s.ended) return;
  // Just after one of the first three pushes, the finger shows the swipe that made it (the gallery's PERFECT PUSH frame).
  let pushed = -1;
  if (s.pushes + s.halfPushes <= 3) for (let i = s.pops.length - 1; i >= 0; i--) if (s.pops[i]!.k === 7 || s.pops[i]!.k === 8) { pushed = s.pops[i]!.t; break; }
  const afterPush = pushed >= 0 && s.tick - pushed < 24;
  if (hint === "SWIPE DOWN AS THE RINGS MEET" || afterPush) {
    const x = DH_HUD_W * 0.66;
    const rest = DH_HUD_H - 206;
    // Seconds from the nearest meeting of the rings (or since the push): the finger presses just before and swipes
    // 70 px down.
    const o = afterPush ? (s.tick - pushed) / 60 : downhillBeat(s.flat).off / 60;
    const pressing = o > -0.14 && o < 0.4;
    const j = Math.min(1, Math.max(0, (o + 0.12) / 0.16));
    const y = rest + 70 * (pressing ? j : 0);
    const a = pressing ? 1 : 0.55;
    if (pressing && j > 0) {
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - Math.max(0, (o - 0.2) / 0.2));
      ctx.shadowColor = "rgba(4,6,12,0.55)";
      ctx.shadowBlur = 5;
      ctx.strokeStyle = TEXT;
      ctx.lineCap = "round";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y - 70 * j - 22);
      ctx.lineTo(x, y - 24);
      ctx.stroke();
      ctx.restore();
    }
    finger(ctx, x, y, a);
    if (pressing) ghostLabel(ctx, "SWIPE DOWN", x, y + 52, 1);
    return;
  }
  // An early tuck (before 25 s) shows the ring for its first 1.5 s, while its hint chip shows, then fades.
  let tuckAt = -1;
  if (s.tuck > 0) for (let i = s.pops.length - 1; i >= 0; i--) if (s.pops[i]!.k === 11) { tuckAt = s.pops[i]!.t; break; }
  const early = tuckAt >= 0 && s.tick < 1500 && s.tick - tuckAt < 90;
  if (hint === "HOLD STILL TO TUCK" || early) {
    const x = DH_HUD_W / 2;
    const y = DH_HUD_H - 140;
    // Tucked: the rim fills over the tuck's first 0.45 s (from its moment). Waiting: it fills and empties on the beat.
    const fill = Math.min(1, early ? (s.tick - tuckAt) / 27 : ((s.tick % (DH_BEAT * 2)) / (DH_BEAT * 2)) * 1.15);
    const alpha = early ? Math.min(1, (90 - (s.tick - tuckAt)) / 20) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = "rgba(4,6,12,0.55)";
    ctx.shadowBlur = 5;
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = TEXT;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "rgba(226,192,122,0.3)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.stroke();
    if (fill > 0) {
      ctx.strokeStyle = GOLD;
      ctx.beginPath();
      ctx.arc(x, y, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill);
      ctx.stroke();
    }
    ctx.restore();
    ghostLabel(ctx, "HOLD STILL", x, y + 52, alpha);
  }
}

/** The hint for this moment, or null (how to lean at the start, the rings while the skis run flat, the tuck). */
export function downhillHint(s: Readonly<DownhillState>): string | null {
  if (s.ended) return null;
  if (s.acted === 0) return s.tick < 240 ? "DRAG SIDEWAYS TO LEAN" : null;
  const lastPop = (k: readonly number[]) => {
    for (let i = s.pops.length - 1; i >= 0; i--) if (k.includes(s.pops[i]!.k)) return s.pops[i]!;
    return null;
  };
  const carve = lastPop([10]);
  if (carve && s.tick - carve.t < 50) return "MID-CARVE: NO PUSH";
  if (s.tuck) {
    const t = lastPop([11]);
    if (t && s.tick - t.t < 90) return s.rev >= DOWNHILL_REV_V3 ? "LEAN GENTLY · TUCK HOLDS" : "SLIDE TO LEAN · TUCK ENDS";
    return null;
  }
  if (s.flat > 0 && s.pushes + s.halfPushes < 3) return "SWIPE DOWN AS THE RINGS MEET";
  if (s.pushes + s.halfPushes >= 3 && s.tick < 1200 && s.flat > 30) return "HOLD STILL TO TUCK";
  return null;
}

/** The juice words for the moments (pops) of the last second, placed through `project`; over him, the latest only. */
function moments(ctx: CanvasRenderingContext2D, s: Readonly<DownhillState>, project: HudProject, head: { x: number; y: number } | null): void {
  // The finish takes over once the run ends (the sim's clock stops there, so the last words would never fade).
  if (s.ended) return;
  let mine: { text: string; kind: "" | "au" | "dim"; alpha: number } | null = null;
  for (const p of s.pops) {
    const age = (s.tick - p.t) / 60;
    if (age < 0 || age > 1.3) continue;
    const fade = 1 - Math.max(0, (age - 0.8) / 0.5);
    const at = (up: number) => project(p.x, p.y, up);
    let word: { text: string; kind: "" | "au" | "dim"; alpha: number } | null = null;
    switch (p.k) {
      case 1: {
        const q = at(2.4);
        if (q) juice(ctx, "CLEAN", q.x, q.y, fade);
        break;
      }
      case 2: {
        const q = at(2.4);
        if (q) juice(ctx, downhillRace(s.rev) ? `MISSED +${downhillWorld(s.rev).missTicks / 60} s` : "MISSED", q.x, q.y, fade, "bad");
        break;
      }
      case 3: {
        const q = at(2.2);
        if (q) juice(ctx, "POLE", q.x, q.y, fade, "bad");
        break;
      }
      case 4: {
        const q = at(2.2);
        if (q) juice(ctx, `GOLD +${DH_GOLD_EACH}`, q.x, q.y, fade, "au");
        break;
      }
      case 5:
        word = { text: "FENCE", kind: "dim", alpha: fade };
        break;
      case 7:
        word = { text: "PERFECT PUSH", kind: "au", alpha: fade };
        break;
      case 8: {
        // Early or late: the beat's offset at the push (the skis ran flat from then to now, or just "HALF PUSH").
        const flatThen = s.flat - (s.tick - p.t);
        const off = flatThen > 0 ? downhillBeat(flatThen).off : 0;
        word = { text: off < 0 ? "EARLY · HALF PUSH" : off > 0 ? "LATE · HALF PUSH" : "HALF PUSH", kind: "", alpha: fade };
        break;
      }
      case 9:
        word = { text: "OFF THE BEAT · NO PUSH", kind: "dim", alpha: fade * 0.9 };
        break;
      case 10:
        word = { text: "CARVING · NO PUSH", kind: "dim", alpha: fade * 0.9 };
        break;
      case 11:
        if (s.tuck) word = { text: "TUCK", kind: "au", alpha: Math.min(1, age / 0.2) * fade };
        break;
    }
    if (word) mine = word;
  }
  if (mine && head) juice(ctx, mine.text, head.x, head.y - 34, mine.alpha, mine.kind);
}

/**
 * downhillRev 2: the split's line for two seconds after a split's gate: the adjusted time there, against this device's
 * best at the level (its own gap to its course's par), or against par with none kept.
 */
export function splitLine(s: Readonly<DownhillState>): string | null {
  if (s.ended || !s.splits?.length) return null;
  const at = [...s.pops].reverse().find((p) => p.k === 12);
  if (!at || s.tick - at.t > 120) return null;
  const n = s.splits.length;
  const gap = downhillSplitGaps(s)[n - 1]!;
  const best = downhillBestShown(s.level, s.rev)?.splits[n - 1];
  return `SPLIT ${n} ${downhillClock(s.splits[n - 1]!)} · ${best === undefined ? `${downhillGap(gap)} ON PAR` : `${downhillGap(gap - best)} ON BEST`}`;
}

/** The whole HUD, in world units. `head` is where his head is drawn (for the words over him). */
export function drawDownhillHud(ctx: CanvasRenderingContext2D, s: Readonly<DownhillState>, project: HudProject, head: { x: number; y: number } | null, finish: HudFinish | null): void {
  // The strip.
  // The gallery's strip: GATES in white (a missed gate says MISSED over him), GOLD in gold.
  stripPill(ctx, 10, 8, "GATES", `${s.passed}/${s.plan.gates.length}`, TEXT, true);
  const gw = spaced(ctx, "GATES", SMALL, 700, 0.66) + spaced(ctx, `${s.passed}/${s.plan.gates.length}`, 14, 800, 0) + 25;
  if (downhillRace(s.rev)) stripPill(ctx, 10 + Math.max(gw, 96) + 8, 8, "TIME", downhillClock(downhillTime(s)), s.missed ? BAD : TEXT, true);
  else stripPill(ctx, 10 + Math.max(gw, 96) + 8, 8, "GOLD", `${s.gold}/${DH_GOLD}`, GOLD, true);
  const kmh = Math.round((s.vy * 54) / 1280);
  stripPill(ctx, DH_HUD_W - DH_HUD_TILT_W - 6, 8, "KM/H", String(kmh), TEXT, false, true);
  // The lean bar.
  if (!s.ended) {
    const x0 = DH_HUD_W * 0.22;
    const x1 = DH_HUD_W * 0.78;
    const y = DH_HUD_H - 30 - 7;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.roundRect(x0, y - 1.5, x1 - x0, 3, 2);
    ctx.fill();
    const k = s.lean / DH_LEAN_MAX;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(x0 + (x1 - x0) * (0.5 + k * 0.46), y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(4,6,12,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const split = splitLine(s);
  const hint = split ? null : downhillHint(s);
  if (split) hintChip(ctx, split);
  if (hint) hintChip(ctx, hint);
  drawDownhillGhost(ctx, s, hint);
  moments(ctx, s, project, head);
  if (finish) {
    if (finish.ended === 1) {
      const a = Math.min(1, Math.max(0, (finish.t - 1.1) / 0.2)) * (1 - Math.min(1, Math.max(0, (finish.t - 2.6) / 0.4)));
      juice(ctx, finish.underPar ? "UNDER PAR" : "FINISHED", DH_HUD_W / 2, finish.y, a, "plate");
    } else {
      const a = Math.min(1, Math.max(0, finish.t / 0.15)) * (1 - Math.min(1, Math.max(0, (finish.t - 2.0) / 0.4)));
      juice(ctx, "TIME", DH_HUD_W / 2, finish.y, a, "bad");
    }
  }
}
