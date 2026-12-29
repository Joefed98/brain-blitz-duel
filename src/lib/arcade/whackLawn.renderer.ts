/**
 * Bonk's dusk garden (whackRev 7, the Speed redesign, 14 Dec 2026; Joe's Speed gallery #718, round 3, look A): a lit
 * garden at dusk seen from a low three-quarter view, the sky and a hedge with string lights along the back, lamp pools on
 * a mown lawn, and the lawn's burrows in rows that grow towards the player (far rows 0.74 of the near ones). Gophers in
 * gold and red hard hats and the hedgehog rise out of their burrows; the rule flip is a full-width sweep down the lawn
 * in the new hat colour. Display only: the sim never reads any of it. A tap belongs to the burrow whose row band and
 * column it falls in (`lawnHoleAt`), and every character is drawn inside its burrow's band, so what is drawn is what
 * the tap names.
 */
import { successFrame } from "./success.renderer";
import { reducedMotion } from "./art.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { CanvasSize } from "./engine";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { paintDiamond, sparkle, WHACK_FLIP_RIM_TICKS, whackFlipRimAge } from "./whack.renderer";
import {
  whackColsOf, whackComboMultiplier, whackDiamondLife, whackGame, whackRowsOf, whackRule,
  WHACK_BOMB, WHACK_RED, WHACK_STATUS_HIT, WHACK_STATUS_RETIRED, WHACK_STATUS_UP, WHACK_STATUS_WRONG, type WhackState,
} from "./whack";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface LawnHole { x: number; y: number; u: number; ry: number; top: number; bottom: number }
export interface LawnLayout { cols: number; rows: number; skyH: number; holes: LawnHole[]; rowTop: number[]; rowBottom: number[]; pitch: number[]; x0: number[] }

/** Far rows are this share of the nearest row's height (the gallery's three-quarter view). */
export const LAWN_FAR_SCALE = 0.74;

/** The lawn's burrows for a canvas of this size: rows from the hedge (10 % of the height) down to 8 px above the bottom. */
export function lawnLayout(width: number, height: number, cols: number, rows: number): LawnLayout {
  const skyH = Math.round(height * 0.1);
  const top = skyH + 14, bottom = height - 8;
  const sc = Array.from({ length: rows }, (_, r) => LAWN_FAR_SCALE + (1 - LAWN_FAR_SCALE) * (rows === 1 ? 1 : r / (rows - 1)));
  const unitH = (bottom - top) / sc.reduce((a, b) => a + b, 0);
  const holes: LawnHole[] = [], rowTop: number[] = [], rowBottom: number[] = [], pitchOf: number[] = [], x0Of: number[] = [];
  let y = top;
  for (let r = 0; r < rows; r++) {
    const k = sc[r]!, rowH = unitH * k, cy = y + rowH * 0.62;
    const pitch = ((width - 8) / cols) * (0.9 + 0.1 * k), x0 = width / 2 - (pitch * (cols - 1)) / 2;
    // The gallery's round 3 (holes about 20 % bigger), held so a risen gopher's hat stays inside its own row's band.
    const u = Math.min(pitch * 0.456, rowH * 0.46);
    rowTop.push(y); rowBottom.push(y + rowH); pitchOf.push(pitch); x0Of.push(x0);
    for (let c = 0; c < cols; c++) holes.push({ x: x0 + c * pitch, y: cy, u, ry: u * 0.46, top: y, bottom: y + rowH });
    y += rowH;
  }
  return { cols, rows, skyH, holes, rowTop, rowBottom, pitch: pitchOf, x0: x0Of };
}

/**
 * The burrow a tap at (x, y) names: the row whose band holds y (above the first row: the first; below the last: the
 * last), then the nearest column in that row. Every point of the lawn names exactly one burrow.
 */
export function lawnHoleAt(layout: LawnLayout, x: number, y: number): number {
  let r = 0;
  while (r < layout.rows - 1 && y >= layout.rowBottom[r]!) r++;
  const c = Math.max(0, Math.min(layout.cols - 1, Math.round((x - layout.x0[r]!) / layout.pitch[r]!)));
  return r * layout.cols + c;
}

const C = {
  gold: "#F2C75C", goldDeep: "#B8862E", red: "#E5303F", redDeep: "#9E1624", redLight: "#FF5A6E",
  furLight: "#C08A55", furDark: "#7A4E2A", muzzle: "#E9C9A0", ink: "#1A0F08", nose: "#3A1E10",
  spineLight: "#9C7A55", spineDark: "#4A2E18", spike: "#5B3A22", belly: "#E8D2B0",
  soil: "#6A4628", soilLight: "#8A5E36", lip: "#B07C48", rim: "#3A2414", lamp: "255,197,107",
};

/* ---------------- the ground, painted once per size ---------------- */

let ground: { key: string; canvas: ArtCanvas } | null = null;

function paintGround(c: Ctx, w: number, h: number, layout: LawnLayout): void {
  const { skyH } = layout;
  const sky = c.createLinearGradient(0, 0, 0, skyH + 4);
  sky.addColorStop(0, "#1C1846"); sky.addColorStop(0.6, "#5A2E5E"); sky.addColorStop(1, "#C8643E");
  c.fillStyle = sky; c.fillRect(0, 0, w, skyH + 4);
  const lawn = c.createLinearGradient(0, skyH, 0, h);
  lawn.addColorStop(0, "#1D3A22"); lawn.addColorStop(1, "#2E5A2C");
  c.fillStyle = lawn; c.fillRect(0, skyH, w, h - skyH);
  // The hedge along the back.
  c.fillStyle = "#0F2214";
  c.beginPath(); c.moveTo(0, skyH + 4);
  for (let x = 0; x <= w; x += 14) c.quadraticCurveTo(x + 7, skyH - 16 - ((x * 7) % 9), x + 14, skyH - 4);
  c.lineTo(w + 14, skyH + 6); c.lineTo(0, skyH + 6); c.closePath(); c.fill();
  // String lights over it.
  c.strokeStyle = "#2A2030"; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-10, skyH * 0.25); c.quadraticCurveTo(w * 0.25, skyH * 0.6, w * 0.5, skyH * 0.3); c.quadraticCurveTo(w * 0.75, 0, w + 10, skyH * 0.35); c.stroke();
  for (let i = 0; i < 14; i++) {
    const t = i / 13, x = t * w, y = skyH * (0.28 + 0.22 * Math.sin(t * Math.PI * 2 + 0.5)) + 4;
    const g = c.createRadialGradient(x, y, 0, x, y, 8);
    g.addColorStop(0, `rgba(${C.lamp},0.55)`); g.addColorStop(1, `rgba(${C.lamp},0)`);
    c.fillStyle = g; c.fillRect(x - 8, y - 8, 16, 16);
    c.fillStyle = "#FFE2A8"; c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill();
  }
  // Lamp pools on the lawn.
  const pool = (cx: number, cy: number, rx: number, ry: number, a: number) => {
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${C.lamp},${0.45 * a})`); g.addColorStop(1, `rgba(${C.lamp},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
  };
  pool(w * 0.1, skyH + 30, w * 0.45, 70, 1);
  pool(w * 0.92, skyH + 60, w * 0.45, 90, 1);
  pool(w * 0.5, h * 0.7, w * 0.6, h * 0.25, 0.5);
  // Mown stripes, a row in two.
  c.fillStyle = "rgba(255,255,255,0.035)";
  for (let r = 0; r < layout.rows; r += 2) c.fillRect(0, layout.rowTop[r]!, w, layout.rowBottom[r]! - layout.rowTop[r]!);
  // Every burrow: a soft shadow, the mound, the dark throat and its back rim.
  for (const { x, y, u, ry } of layout.holes) {
    c.fillStyle = "rgba(0,0,0,0.22)";
    c.beginPath(); c.ellipse(x, y + ry * 0.45, u * 1.26, ry * 1.6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = C.soil; c.beginPath(); c.ellipse(x, y, u * 1.12, ry * 1.35, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = C.soilLight; c.beginPath(); c.ellipse(x, y - ry * 0.12, u * 1.12, ry * 1.2, 0, 0, Math.PI * 2); c.fill();
    const throat = c.createRadialGradient(x, y - ry * 0.3, 0, x, y, u);
    throat.addColorStop(0, "#050302"); throat.addColorStop(0.8, "#160D07"); throat.addColorStop(1, "#2A190D");
    c.fillStyle = throat; c.beginPath(); c.ellipse(x, y, u, ry, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = C.rim; c.lineWidth = Math.max(2, u * 0.08);
    c.beginPath(); c.ellipse(x, y, u, ry, 0, Math.PI, Math.PI * 2); c.stroke();
  }
}

function groundFor(width: number, height: number, scale: number, layout: LawnLayout): ArtCanvas | null {
  const key = `${width}x${height}@${scale}:${layout.cols}x${layout.rows}`;
  if (ground?.key === key) return ground.canvas;
  const canvas = artCanvas(Math.ceil(width * scale), Math.ceil(height * scale)), c = canvas ? artContext(canvas) : null;
  if (!canvas || !c) return null;
  c.scale(scale, scale);
  paintGround(c, width, height, layout);
  ground = { key, canvas };
  return canvas;
}

/* ---------------- the characters ---------------- */

/** Kinds drawn: 0 gold hat, 1 red hat, 2 hedgehog, 6 the crowned gopher, 7 the curled hedgehog. */
export const LAWN_CROWN = 6;
export const LAWN_CURLED = 7;
/** whackRev 8: the red hat as a pointed cone, so the two hats differ by shape as well as colour. */
export const LAWN_RED_CONE = 8;

/** A gopher standing in a burrow at (x, y) of half width u, risen `rise` (0 down, 1 up). */
export function paintLawnGopher(c: Ctx, x: number, y: number, u: number, kind: number, rise = 1): void {
  const top = y - u * 1.25 * rise, bw = u * 0.78;
  const fur = c.createRadialGradient(x - bw * 0.2, top + bw * 0.5, 0, x, top + bw, bw * 2);
  fur.addColorStop(0, C.furLight); fur.addColorStop(1, C.furDark);
  c.fillStyle = fur;
  c.beginPath(); c.moveTo(x - bw, y + u); c.lineTo(x - bw, top + bw); c.arc(x, top + bw, bw, Math.PI, 0); c.lineTo(x + bw, y + u); c.closePath(); c.fill();
  c.fillStyle = C.muzzle; c.beginPath(); c.ellipse(x, top + bw * 1.55, bw * 0.5, bw * 0.38, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = C.ink;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * bw * 0.36, top + bw, bw * 0.15, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = "#fff";
  c.beginPath(); c.arc(x - bw * 0.32, top + bw * 0.95, bw * 0.05, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + bw * 0.4, top + bw * 0.95, bw * 0.05, 0, Math.PI * 2); c.fill();
  c.fillStyle = C.nose; c.beginPath(); c.ellipse(x, top + bw * 1.32, bw * 0.16, bw * 0.11, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#FFF8EC"; c.beginPath(); c.roundRect(x - bw * 0.13, top + bw * 1.5, bw * 0.26, bw * 0.24, bw * 0.04); c.fill();
  if (kind === LAWN_CROWN) {
    const cy = top + bw * 0.38, cw = bw * 0.95;
    const g = c.createLinearGradient(0, cy - bw * 0.75, 0, cy + bw * 0.2);
    g.addColorStop(0, "#FFF3CC"); g.addColorStop(0.5, C.gold); g.addColorStop(1, C.goldDeep);
    c.fillStyle = g; c.strokeStyle = "#8A6420"; c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - cw, cy + bw * 0.2); c.lineTo(x - cw, cy - bw * 0.55); c.lineTo(x - cw * 0.5, cy - bw * 0.1); c.lineTo(x, cy - bw * 0.75);
    c.lineTo(x + cw * 0.5, cy - bw * 0.1); c.lineTo(x + cw, cy - bw * 0.55); c.lineTo(x + cw, cy + bw * 0.2); c.closePath(); c.fill(); c.stroke();
    for (const [dx, dy, r, col] of [[0, -0.05, 0.13, C.redLight], [-0.6, 0.02, 0.09, "#4D8CFF"], [0.6, 0.02, 0.09, "#3DDC84"]] as const) {
      c.fillStyle = col; c.beginPath(); c.arc(x + dx * cw, cy + dy * bw, r * bw, 0, Math.PI * 2); c.fill();
    }
    return;
  }
  if (kind === LAWN_RED_CONE) {
    c.fillStyle = C.red;
    c.beginPath(); c.moveTo(x - bw * 0.8, top + bw * 0.6); c.lineTo(x, top - bw * 0.12); c.lineTo(x + bw * 0.8, top + bw * 0.6); c.closePath(); c.fill();
    c.fillStyle = C.redDeep; c.fillRect(x - bw * 1.12, top + bw * 0.54, bw * 2.24, bw * 0.2);
    return;
  }
  const hat = kind === 1 ? C.red : C.gold, hatS = kind === 1 ? C.redDeep : C.goldDeep;
  c.fillStyle = hat;
  c.beginPath(); c.moveTo(x - bw * 0.95, top + bw * 0.62);
  c.quadraticCurveTo(x - bw * 0.95, top - bw * 0.12, x, top - bw * 0.12);
  c.quadraticCurveTo(x + bw * 0.95, top - bw * 0.12, x + bw * 0.95, top + bw * 0.62); c.closePath(); c.fill();
  c.beginPath(); c.roundRect(x - bw * 1.12, top + bw * 0.52, bw * 2.24, bw * 0.22, bw * 0.11); c.fill();
  c.fillStyle = hatS; c.beginPath(); c.roundRect(x - bw * 0.12, top - bw * 0.1, bw * 0.24, bw * 0.65, bw * 0.1); c.fill();
  c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.ellipse(x - bw * 0.4, top + bw * 0.15, bw * 0.22, bw * 0.1, 0, 0, Math.PI * 2); c.fill();
}

/** The hedgehog standing in its burrow (curled: rolled into a ball of spines, the loss). */
export function paintLawnHedgehog(c: Ctx, x: number, y: number, u: number, curled: boolean, rise = 1): void {
  const bw = u * 0.85;
  const spine = (cx: number, cy: number, r: number) => {
    const g = c.createRadialGradient(cx - r * 0.2, cy - r * 0.4, 0, cx, cy, r * 1.6);
    g.addColorStop(0, C.spineLight); g.addColorStop(1, C.spineDark);
    return g;
  };
  c.fillStyle = C.spike;
  if (curled) {
    const cy = y - bw * 0.55, R = bw;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      c.beginPath();
      c.moveTo(x + R * 0.8 * Math.cos(a + 0.13), cy + R * 0.8 * Math.sin(a + 0.13));
      c.lineTo(x + R * 1.28 * Math.cos(a), cy + R * 1.28 * Math.sin(a));
      c.lineTo(x + R * 0.8 * Math.cos(a - 0.13), cy + R * 0.8 * Math.sin(a - 0.13)); c.closePath(); c.fill();
    }
    c.fillStyle = spine(x, cy, R); c.beginPath(); c.arc(x, cy, R, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "rgba(232,210,176,0.7)"; c.lineWidth = 2; c.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4, rr = R * (0.25 + (0.6 * ((i * 37) % 10)) / 10);
      c.beginPath(); c.moveTo(x + rr * Math.cos(a), cy + rr * Math.sin(a)); c.lineTo(x + (rr + R * 0.18) * Math.cos(a), cy + (rr + R * 0.18) * Math.sin(a)); c.stroke();
    }
    c.strokeStyle = "#2A1608"; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x - R * 0.35, cy + R * 0.55); c.quadraticCurveTo(x, cy + R * 0.85, x + R * 0.35, cy + R * 0.55); c.stroke();
    return;
  }
  const top = y - u * 1.1 * rise, cy = top + bw;
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI, R = bw * 1.05;
    c.beginPath();
    c.moveTo(x + R * 0.7 * Math.cos(a - 0.15), cy + R * 0.7 * Math.sin(a - 0.15));
    c.lineTo(x + R * 1.22 * Math.cos(a), cy + R * 1.22 * Math.sin(a));
    c.lineTo(x + R * 0.7 * Math.cos(a + 0.15), cy + R * 0.7 * Math.sin(a + 0.15)); c.closePath(); c.fill();
  }
  c.fillStyle = spine(x, cy, bw);
  c.beginPath(); c.moveTo(x - bw, y + u); c.lineTo(x - bw, cy); c.arc(x, cy, bw, Math.PI, 0); c.lineTo(x + bw, y + u); c.closePath(); c.fill();
  c.fillStyle = C.belly; c.beginPath(); c.ellipse(x, top + bw * 1.35, bw * 0.62, bw * 0.48, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = C.ink;
  for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * bw * 0.25, top + bw * 1.2, bw * 0.1, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.arc(x, top + bw * 1.48, bw * 0.12, 0, Math.PI * 2); c.fill();
}

/** Clips to everything above the burrow's mouth plus the mouth itself, so a character rises out of the ground. */
function clipBurrow(c: Ctx, h: LawnHole): void {
  c.beginPath();
  c.rect(h.x - h.u * 3, h.top - h.u * 2, h.u * 6, h.y - (h.top - h.u * 2));
  c.ellipse(h.x, h.y, h.u, h.ry, 0, 0, Math.PI * 2);
  c.clip();
}

/** The soil lip in front of a burrow, drawn over whatever stands in it. */
function frontLip(c: Ctx, h: LawnHole): void {
  const { x, y, u, ry } = h;
  c.fillStyle = C.soilLight;
  c.beginPath();
  c.ellipse(x, y - ry * 0.05, u * 1.12, ry * 1.3, 0, 0, Math.PI);
  c.ellipse(x, y, u, ry, 0, Math.PI, 0, true);
  c.closePath(); c.fill();
  c.strokeStyle = C.lip; c.lineWidth = 2;
  c.beginPath(); c.ellipse(x, y, u, ry, 0, 0, Math.PI); c.stroke();
}

function character(c: Ctx, h: LawnHole, kind: number, rise: number, scale = 1, dy = 0): void {
  c.save();
  clipBurrow(c, h);
  c.translate(h.x, h.y + dy); c.scale(scale, scale); c.translate(-h.x, -h.y);
  if (kind === WHACK_BOMB) paintLawnHedgehog(c, h.x, h.y, h.u, false, rise);
  else if (kind === LAWN_CURLED) paintLawnHedgehog(c, h.x, h.y, h.u * 0.8, true);
  else paintLawnGopher(c, h.x, h.y, h.u, kind, rise);
  c.restore();
  frontLip(c, h);
}

/* ---------------- the frame ---------------- */

function pixelScale(ctx: CanvasRenderingContext2D): number {
  const s = ctx.getTransform().a;
  return Math.min(3, Math.max(1, Math.round(s * 4) / 4));
}

/** How far down the lawn the rule flip's sweep has come (0–1), or -1 once it has passed (WHACK_FLIP_SWEEP_TICKS). */
export const WHACK_FLIP_SWEEP_TICKS = 24;

function drawSweep(ctx: CanvasRenderingContext2D, state: WhackState, w: number, h: number, layout: LawnLayout): void {
  const age = whackFlipRimAge(state);
  if (age < 0) return;
  const red = whackRule(state.schedule.flips, state.tick) === WHACK_RED;
  const rgb = red ? "229,48,63" : "242,199,92", light = red ? "255,138,153" : "255,231,168";
  const calm = reducedMotion();
  ctx.save();
  if (!calm && age < WHACK_FLIP_SWEEP_TICKS) {
    // A full-width band sweeps down the lawn from the banner; the lawn it has passed stays tinted.
    const p = age / WHACK_FLIP_SWEEP_TICKS, bh = h * 0.24, cY = -bh / 2 + p * (h + bh);
    ctx.fillStyle = `rgba(${rgb},0.2)`; ctx.fillRect(0, 0, w, Math.max(0, cY - bh / 2));
    const g = ctx.createLinearGradient(0, cY - bh / 2, 0, cY + bh / 2);
    g.addColorStop(0, `rgba(${rgb},0.25)`); g.addColorStop(0.7, `rgba(${rgb},0.9)`); g.addColorStop(0.93, `rgba(${light},1)`); g.addColorStop(1, `rgba(${light},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, cY - bh / 2, w, bh);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(255,255,255,${0.35 - i * 0.05})`; ctx.fillRect(0, cY + bh / 2 - 6 - i * 10, w, 2); }
    // The pinned banner owns the instruction. Keep the colour sweep clear of type.
  } else {
    // Then (or at once, under reduced motion) the lawn's edge glows the new colour, fading out.
    const fade = calm ? 0.85 : Math.max(0, 1 - (age - WHACK_FLIP_SWEEP_TICKS) / (WHACK_FLIP_RIM_TICKS - WHACK_FLIP_SWEEP_TICKS));
    ctx.globalAlpha = fade;
    ctx.strokeStyle = `rgba(${rgb},0.7)`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(3, layout.skyH + 3, w - 6, h - layout.skyH - 6, 16); ctx.stroke();
  }
  ctx.restore();
}

/** Bonk on whackRev 7's lawn, filling the canvas. */
export function drawBonkLawn(ctx: CanvasRenderingContext2D, state: WhackState, size: CanvasSize): void {
  const w = size.width, h = size.height;
  const layout = lawnLayout(w, h, whackColsOf(state), whackRowsOf(state));
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  const bg = groundFor(w, h, pixelScale(ctx), layout);
  if (bg) ctx.drawImage(bg, 0, 0, w, h);
  else paintGround(ctx, w, h, layout);
  const calm = reducedMotion() || arcadeReducedEffects();

  const { kind, hole, at: spawn } = state.schedule;
  const tick = state.tick;
  // Back rows first, so a near row's lip is never under a far row's gopher.
  const order = Array.from({ length: state.next }, (_, i) => i).sort((a, b) => (hole[a] ?? 0) - (hole[b] ?? 0));
  for (const i of order) {
    const spawnTick = spawn[i], doneTick = state.doneTick[i], holeAt = hole[i], k = kind[i];
    if (spawnTick === undefined || doneTick === undefined || holeAt === undefined || k === undefined || spawnTick > tick) continue;
    const look = state.ag && k === WHACK_RED ? LAWN_RED_CONE : k;
    const hl = layout.holes[holeAt];
    if (!hl) continue;
    const st = state.status[i];
    if (st === WHACK_STATUS_UP) {
      const grow = calm ? 1 : Math.min(1, (tick - spawnTick + 1) / 7);
      // A warm light in the burrow behind every risen target (the same for every kind).
      ctx.save(); ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.u, hl.ry, 0, 0, Math.PI * 2); ctx.clip();
      const glow = ctx.createRadialGradient(hl.x, hl.y, 0, hl.x, hl.y, hl.u);
      glow.addColorStop(0, `rgba(255,226,160,${0.6 * grow})`); glow.addColorStop(1, "rgba(255,226,160,0)");
      ctx.fillStyle = glow; ctx.fillRect(hl.x - hl.u, hl.y - hl.ry, hl.u * 2, hl.ry * 2); ctx.restore();
      character(ctx, hl, look, grow);
      // whackRev 8: tapped before its colour was on; it stays up under the wrong tap's red flash.
      if (doneTick > 0 && tick - doneTick < 18) {
        ctx.fillStyle = `rgba(229,48,63,${0.45 * (1 - (tick - doneTick) / 18)})`;
        ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.u * 1.15, hl.ry * 1.4, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (st === WHACK_STATUS_RETIRED) {
      const fall = (tick - doneTick) / 10;
      if (fall < 1) character(ctx, hl, look, 1 - fall);
    } else if (st === WHACK_STATUS_HIT) {
      const age = tick - doneTick;
      if (age < 8 && !calm) {
        // The bonked gopher squashes down into its burrow.
        const q = age / 8;
        character(ctx, hl, look, 1 - q * 0.7, 1, 0);
      }
      if (age < 12) {
        const p = age / 12;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        const g = ctx.createRadialGradient(hl.x, hl.y - hl.u * 0.4, 0, hl.x, hl.y - hl.u * 0.4, hl.u * 1.4);
        g.addColorStop(0, "rgba(255,226,140,0.6)"); g.addColorStop(1, "rgba(255,226,140,0)");
        ctx.fillStyle = g; ctx.fillRect(hl.x - hl.u * 1.4, hl.y - hl.u * 1.8, hl.u * 2.8, hl.u * 2.8);
        ctx.strokeStyle = C.gold; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.u * (1 + (calm ? 0.1 : age * 0.04)), hl.ry * (1.2 + (calm ? 0.1 : age * 0.05)), 0, 0, Math.PI * 2); ctx.stroke();
        if (!calm) {
          ctx.fillStyle = "#FFE7A8";
          for (let s = 0; s < 6; s++) { const a = (s / 6) * Math.PI * 2 + 0.3; sparkle(ctx, hl.x + Math.cos(a) * hl.u * (0.6 + p), hl.y - hl.u * 0.5 + Math.sin(a) * hl.u * (0.5 + p * 0.8), hl.u * 0.16 * (1 - p)); }
        }
        ctx.restore();
      }
    } else if (st === WHACK_STATUS_WRONG) {
      const age = tick - doneTick;
      if (age < 18) {
        // A wrong tap: the hedgehog curls into a ball of spines; a wrong hat ducks with a red flash.
        ctx.save();
        ctx.globalAlpha = age < 12 ? 1 : 1 - (age - 12) / 6;
        if (k === WHACK_BOMB) character(ctx, hl, LAWN_CURLED, 1);
        else character(ctx, hl, look, Math.max(0, 1 - age / 10));
        ctx.fillStyle = `rgba(229,48,63,${0.45 * (1 - age / 18)})`;
        ctx.beginPath(); ctx.ellipse(hl.x, hl.y, hl.u * 1.15, hl.ry * 1.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
  if (state.dp) drawLawnDiamonds(ctx, state, layout, calm);

  let lastHit = -1;
  for (let i = 0; i < state.status.length; i++) if (state.status[i] === WHACK_STATUS_HIT && (lastHit < 0 || (state.doneTick[i] ?? 0) > (state.doneTick[lastHit] ?? 0))) lastHit = i;
  const hitHole = layout.holes[state.schedule.hole[lastHit] ?? 0] ?? layout.holes[0]!;
  if (state.dp && lastHit >= 0) {
    const m = whackComboMultiplier(state.dp.combo), age = tick - (state.doneTick[lastHit] ?? -99);
    if (state.dp.combo > 0 && m >= 2 && age >= 0 && age < 18) drawComboTag(ctx, hitHole.x, hitHole.top + 4, hitHole.u, m, age, calm);
  }
  drawSweep(ctx, state, w, h, layout);
  successFrame(ctx, { id: "whack", tick, count: state.hits, misses: state.wrong + state.bombs + state.empty, colour: C.gold, width: w, height: h, eventTick: state.doneTick[lastHit], point: { x: hitHole.x, y: hitHole.y - hitHole.u, shape: "spark" }, enabled: lastHit >= 0 && state.tick - (state.doneTick[lastHit] ?? -99) < 2 });
  ctx.restore();
}

function drawLawnDiamonds(ctx: CanvasRenderingContext2D, state: WhackState, layout: LawnLayout, calm: boolean): void {
  const dp = state.dp!;
  for (let d = 0; d < dp.at.length; d++) {
    const hl = layout.holes[dp.hole[d]!];
    if (!hl) continue;
    const r = hl.u * 0.62;
    if (dp.status[d] === WHACK_STATUS_UP) {
      const age = state.tick - dp.at[d]!;
      const grow = calm ? 1 : Math.min(1, (age + 1) / 5);
      ctx.save(); clipBurrow(ctx, hl);
      const glow = ctx.createRadialGradient(hl.x, hl.y - r, 0, hl.x, hl.y - r, hl.u * 1.3);
      glow.addColorStop(0, `rgba(160,226,255,${0.7 * grow})`); glow.addColorStop(1, "rgba(160,226,255,0)");
      ctx.fillStyle = glow; ctx.fillRect(hl.x - hl.u * 1.3, hl.y - hl.u * 2.2, hl.u * 2.6, hl.u * 2.6);
      paintDiamond(ctx, hl.x, hl.y - r * grow, r * (0.4 + 0.6 * grow));
      ctx.restore();
      frontLip(ctx, hl);
      const left = Math.max(0, 1 - age / whackDiamondLife(dp)), phase = calm ? 0.5 : (age % 8) / 8;
      ctx.fillStyle = `rgba(255,255,255,${0.55 + 0.4 * left})`;
      sparkle(ctx, hl.x + r * 0.95, hl.y - r * 1.6, r * (0.16 + 0.12 * Math.sin(phase * Math.PI)));
    } else if (dp.status[d] === WHACK_STATUS_HIT) {
      const age = state.tick - dp.done[d]!;
      if (age < 0 || age >= 16) continue;
      const p = age / 16;
      ctx.save(); ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = "#E8FBFF"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hl.x, hl.y - r, r * (1 + (calm ? 0.2 : age * 0.07)), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}

function drawComboTag(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, m: number, age: number, calm: boolean): void {
  const size = Math.max(14, Math.round(u * 0.5));
  ctx.save();
  ctx.globalAlpha = age < 12 ? 1 : 1 - (age - 12) / 6;
  ctx.font = `800 ${size}px Archivo, system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const ty = y + size / 2 - (calm ? 0 : age * 0.6);
  ctx.lineWidth = Math.max(3, size * 0.2); ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(20,12,6,0.9)"; ctx.strokeText(`×${m}`, x, ty);
  ctx.fillStyle = C.gold; ctx.fillText(`×${m}`, x, ty);
  ctx.restore();
}

/**
 * The run's finish on the lawn (display only; drawn on the stage's overlay canvas over the board): a winning run (the
 * stage's own threshold) crowns the gopher in the middle burrow, drawn big under a gold glow with sparkles; a losing run
 * curls the hedgehog there under a red one. `ms` since the run ended; reduced motion: the final frame at once.
 */
export function drawLawnFinish(ctx: CanvasRenderingContext2D, won: boolean, ms: number, width: number, height: number, reduced: boolean): void {
  const p = reduced ? 1 : Math.min(1, ms / 450);
  const ease = 1 - (1 - p) ** 3;
  ctx.save();
  ctx.fillStyle = `rgba(4,6,12,${0.55 * ease})`; ctx.fillRect(0, 0, width, height);
  const x = width / 2, cy = height * 0.52, u = Math.min(width * 0.23, 86);
  const hl: LawnHole = { x, y: cy, u, ry: u * 0.46, top: cy - u * 2.4, bottom: cy + u };
  const col = won ? "242,199,92" : "255,90,110";
  const g = ctx.createRadialGradient(x, cy - u * 0.6, 0, x, cy - u * 0.6, u * 1.9);
  g.addColorStop(0, `rgba(${col},${0.32 * ease})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - u * 2, cy - u * 2.6, u * 4, u * 4);
  ctx.globalAlpha = ease;
  ctx.fillStyle = C.soilLight; ctx.beginPath(); ctx.ellipse(x, cy, u * 1.12, hl.ry * 1.35, 0, 0, Math.PI * 2); ctx.fill();
  const throat = ctx.createRadialGradient(x, cy - hl.ry * 0.3, 0, x, cy, u);
  throat.addColorStop(0, "#050302"); throat.addColorStop(1, "#2A190D");
  ctx.fillStyle = throat; ctx.beginPath(); ctx.ellipse(x, cy, u, hl.ry, 0, 0, Math.PI * 2); ctx.fill();
  character(ctx, hl, won ? LAWN_CROWN : LAWN_CURLED, won ? 1.1 * ease : 1);
  if (won && !reduced) {
    ctx.fillStyle = "#FFE7A8";
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52 + ms / 900, rr = u * (1.5 + (i % 3) * 0.25);
      sparkle(ctx, x + rr * Math.cos(a), cy - u * 0.9 + rr * Math.sin(a) * 0.8, 9 * (0.6 + 0.4 * Math.sin(ms / 160 + i)));
    }
  }
  ctx.restore();
}

/* ---------------- through the shared arcade layer ---------------- */

function lawnMissAt(state: WhackState, width: number, height: number): { x: number; y: number } | null {
  let last = -1;
  for (let i = 0; i < state.status.length; i++) if (state.status[i] === WHACK_STATUS_WRONG && (last < 0 || (state.doneTick[i] ?? 0) > (state.doneTick[last] ?? 0))) last = i;
  const hole = state.schedule.hole[last];
  if (last < 0 || hole === undefined || state.tick - (state.doneTick[last] ?? 0) > 6) return null;
  const hl = lawnLayout(width, height, whackColsOf(state), whackRowsOf(state)).holes[hole];
  return hl ? { x: hl.x, y: hl.y - hl.u * 0.5 } : null;
}
let lawnSpec: ArcadeFxSpec<WhackState> | null = null;
export function drawBonkLawnWithFx(ctx: CanvasRenderingContext2D, state: WhackState, size: CanvasSize): void {
  if (!lawnSpec || lawnSpec.width !== size.width || lawnSpec.height !== size.height) {
    const { width, height } = size;
    lawnSpec = { game: "whack", world: "realworld", width, height, events: [], shake: false, fit: "world", misses: [{ count: (s) => s.wrong + s.bombs + s.empty, at: (s) => lawnMissAt(s, width, height) }] };
  }
  arcadeFx(ctx, lawnSpec, state, () => drawBonkLawn(ctx, state, size), size);
}

export const whackLawnArtGame = { ...whackGame, draw: drawBonkLawnWithFx };
