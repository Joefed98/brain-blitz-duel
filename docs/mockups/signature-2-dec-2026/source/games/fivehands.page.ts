/**
 * Five Hands: today (main's renderer on real bot runs at fiveHandsRev 4) beside visible drafting (main's renderer for
 * the table, rows, tags and plaque; the pair, the discard line, the level additions and the motion drawn here in the
 * same card art). Mockup only.
 */
import { arrow, ease, phone, pill, ring, say, type FrameId, type Phone } from "../kit";
import { drawFiveHands, fhPointsShown, fhDiscardBox, fhSlotBox, FH_DISCARD_H, FH_DISCARD_W, FH_WORLD_H, FH_WORLD_W } from "@/lib/arcade/cards/fiveHands.renderer";
import { drawRealCard, drawTableFelt, preloadRealArt, realArtReady, REAL_ART } from "@/lib/arcade/cards/realArt.renderer";
import { drawChip, roundRect, CARD_FONT } from "@/lib/arcade/cards/cards.renderer";
import { tableFinish, tableStats } from "@/lib/arcade/cards/table.renderer";
import { fhRowHand } from "@/lib/arcade/cards/fiveHands";
import { isRed, rankOf, RANK_LABELS, suitOf } from "@/lib/arcade/cards/cards";

const W = FH_WORLD_W;
const H = FH_WORLD_H;
const ROW_INSET = 2;
const ROW_CARD_W = 75;
const ROW_CARD_H = 84 + 6 - 2;
const ROW_GAP = (W - 2 * ROW_INSET - 5 * ROW_CARD_W) / 4;
/** The new pair: two face-up cards, each a 44 px+ target (80 × 116 world ≈ 75 × 119 CSS px). */
const PAIR_W = 80;
const PAIR_H = 116;
const PAIR_Y = 530;
const pairX = (i: number) => W / 2 - PAIR_W - 8 + i * (PAIR_W + 16);
const DECK = { x: 20, y: 548, w: 52, h: 76 };

export async function preload(): Promise<void> {
  // The gallery server serves the repo root, so main's art lives under /public/ here (the app serves it at /).
  for (const k of Object.keys(REAL_ART) as (keyof typeof REAL_ART)[]) {
    const art = REAL_ART[k] as { url: string };
    if (!art.url.startsWith("/public/")) art.url = `/public${art.url}`;
  }
  preloadRealArt(["cards", "felt"]);
  for (let i = 0; i < 200 && !(realArtReady("cards") && realArtReady("felt")); i++) await new Promise((r) => setTimeout(r, 50));
  if (!realArtReady("cards") || !realArtReady("felt")) throw new Error("card art did not load");
}

/* ------------------------------------------------------------------ data */

interface Draft {
  deck: number[];
  rows: number[][];
  turn: number;
  picks: { pick: number; row: number; slot: number; card: number; passed: number }[];
}
interface Split {
  rowPts: number;
  twoPair: number;
  made: number;
  total: number;
  parts: { rows: number; col: number; two: number };
}

/** The 5 × 5 table after T picks (free placement: -1 an empty slot; the dealt five in slot 1 of each row). */
function rowsAt(d: Draft, T: number): number[][] {
  const rows = d.deck.slice(0, 5).map((c) => [c, -1, -1, -1, -1]);
  for (let t = 0; t < T; t++) rows[d.picks[t]!.row]![d.picks[t]!.slot] = d.picks[t]!.card;
  return rows;
}
const compact = (row: number[]) => row.filter((c) => c >= 0);
const offer = (d: Draft, T: number): [number, number] => [d.deck[5 + 2 * T]!, d.deck[6 + 2 * T]!].sort((a, b) => a - b) as [number, number];
const offerIndex = (d: Draft, T: number) => offer(d, T).indexOf(d.picks[T]!.card);

/** Joe's split (18 Dec 2026): five rows 130 (full at 125 hand points), the chosen column 50 (full at 25), rows of two
 *  pair or better 20 (5 each, full at 4). One hand table (today's flat one) at every level. */
function split(rows: number[][], colPts: number): Split {
  const hands = rows.map((row) => fhRowHand(compact(row), 3));
  const rowPts = hands.reduce((s, h) => s + h.points, 0);
  const made = hands.filter((h) => h.points > 0).length;
  const twoPair = hands.filter((h) => h.points >= 20).length;
  const parts = { rows: Math.floor((130 * Math.min(125, rowPts)) / 125), col: Math.floor((50 * Math.min(25, colPts)) / 25), two: 5 * Math.min(4, twoPair) };
  return { rowPts, twoPair, made, parts, total: Math.max(1, parts.rows + parts.col + parts.two) };
}

/** The live provisional column: the best hand standing in any column so far (the column part ticks up during play;
 *  the end pick replaces it, and on a buzzer the best column as it stands is taken). */
function liveCol(rows: number[][]): { k: number; points: number } {
  let best = { k: -1, points: 0 };
  for (let k = 0; k < 5; k++) {
    const h = fhRowHand(compact(rows.map((r) => r[k]!)), 3);
    if (h.points > best.points) best = { k, points: h.points };
  }
  return best;
}

/** A state for main's renderer: the rows left empty (it draws the table, the slots and the HUD; the cards go on here,
 *  since free placement leaves gaps its rows cannot hold), unless `full` (every slot filled: main draws them). */
function state(d: Draft, T: number, extra: Record<string, unknown> = {}, full = false) {
  const rows = full ? rowsAt(d, T) : [[], [], [], [], []];
  return { tick: 600 + T * 150, rev: 4, deck: d.deck, turn: Math.min(19, T), rows, rejects: 0, acted: 1, ended: 0, finishTick: 0, lastRow: -1, lastTick: 0, std: 1, pick: -1, pickTick: 0, ...extra };
}

/* ------------------------------------------------------------------ drawing */

let F11 = 11;

function world(p: Phone, fn: (ctx: CanvasRenderingContext2D) => void): void {
  const ctx = p.ctx;
  ctx.save();
  const sx = p.size.width / W, sy = p.size.height / H;
  ctx.scale(sx, sy);
  // On a smaller phone the world shrinks; an 11 px label is kept at 10 px or more on screen (unchanged at 390 × 844).
  F11 = Math.max(11, Math.ceil((10.2 / Math.sqrt(sx * sy)) * 10) / 10);
  fn(ctx);
  ctx.restore();
}

/** Repaints a band of the table (felt and wood exactly as main paints them), so the new parts draw on a clean table. */
function repaint(ctx: CanvasRenderingContext2D, y: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, W, h);
  ctx.clip();
  drawTableFelt(ctx, W, H, H - 9);
  ctx.restore();
}

/** The HUD band as main draws it, with the new score (the split's total) and the turn. */
function hud(ctx: CanvasRenderingContext2D, points: number, turn: number, made: number): void {
  repaint(ctx, 0, 40);
  ctx.save();
  ctx.translate(0, -4);
  const used = drawChip(ctx, 10, 9, "POINTS", String(points), { gold: true, brass: true });
  ctx.restore();
  ctx.save();
  ctx.translate(used + 10, 0);
  tableStats(ctx, W - used - 10, [["TURN", `${Math.min(20, turn + 1)}/20`], ["HANDS", `${made}/5`]]);
  ctx.restore();
}

function slotBox(r: number, k: number) {
  return { x: ROW_INSET + k * (ROW_CARD_W + ROW_GAP), y: fhSlotBox(r, 0).y - 3 + 1 };
}

/** The discard line: every passed card, in order, oldest on the left (main's place and size), the newest lit. */
function discards(ctx: CanvasRenderingContext2D, d: Draft, n: number, label = true): void {
  repaint(ctx, 650, 92);
  if (label) {
    ctx.save();
    ctx.fillStyle = "rgba(246,235,208,0.72)";
    ctx.font = `700 14px ${CARD_FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`PASSED ${n}`, 12, 667);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(246,235,208,0.5)";
    ctx.font = `700 12px ${CARD_FONT}`;
    ctx.fillText(`${52 - 5 - 2 * n} unseen`, W - 12, 667);
    ctx.restore();
  }
  for (let i = 0; i < n; i++) {
    const b = fhDiscardBox(i);
    const c = d.picks[i]!.passed;
    drawRealCard(ctx, c, b.x, b.y, FH_DISCARD_W, FH_DISCARD_H, { dim: i === n - 1 ? 0 : 0.5, glow: i === n - 1 ? 0.45 : 0 });
  }
}

/** The pair zone: the deck, the two face-up cards (or what is left of them), a prompt. */
function pairZone(ctx: CanvasRenderingContext2D, d: Draft, T: number, o: { hide?: number[]; lit?: number; prompt?: string; deckLeft?: number }): void {
  repaint(ctx, 498, 150);
  const left = o.deckLeft ?? 52 - 5 - 2 * T;
  drawRealCard(ctx, -1, DECK.x + 4, DECK.y + 4, DECK.w, DECK.h, { down: true });
  drawRealCard(ctx, -1, DECK.x, DECK.y, DECK.w, DECK.h, { down: true });
  ctx.save();
  ctx.fillStyle = "#ffe7a6";
  ctx.font = `800 13px ${CARD_FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(`DECK ${left}`, DECK.x + DECK.w / 2 + 2, DECK.y + DECK.h + 20);
  ctx.restore();
  if (o.prompt) say(ctx, W / 2, 516, o.prompt, { size: 14, color: "#FFE7A3", font: CARD_FONT });
  const pair = offer(d, T);
  pair.forEach((c, i) => {
    if (o.hide?.includes(i)) {
      roundRect(ctx, pairX(i), PAIR_Y, PAIR_W, PAIR_H, 8);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(255,214,110,0.32)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      return;
    }
    drawRealCard(ctx, c, pairX(i), PAIR_Y, PAIR_W, PAIR_H, { glow: o.lit === i ? 1 : 0.35, lift: o.lit === i ? 0.8 : 0 });
  });
}

/** A thumb's touch: a soft cream ring (the 44 px target it lands in). */
function touch(ctx: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, k) * 0.9;
  ctx.fillStyle = "rgba(255,243,200,0.28)";
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ring(ctx, x, y, 22 + (1 - Math.min(1, k)) * 10, "rgba(255,243,200,0.9)", 2.5);
}

/** Main's row tag ("PAIR · +15"), as fiveHands.renderer draws it under a row. */
const SHORT: Record<string, string> = { "Three of a kind": "THREE OF A KIND", "Four of a kind": "FOUR OF A KIND" };
function rowTag(ctx: CanvasRenderingContext2D, y: number, name: string, points: number): void {
  if (!points) return;
  const text = `${SHORT[name] ?? name.toUpperCase()} · +${points}`;
  ctx.save();
  ctx.font = `900 14px ${CARD_FONT}`;
  const w = Math.ceil(ctx.measureText(text).width) + 20;
  const gold = ctx.createLinearGradient(0, y - 10, 0, y + 10);
  gold.addColorStop(0, "#fff3c8");
  gold.addColorStop(1, "#f2c75c");
  roundRect(ctx, (W - w) / 2, y - 10, w, 20, 10);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.fillStyle = "#2a1608";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

interface Lock {
  row: number;
  slot: number;
  until: number;
}

/** The base table for turn T: main's table and slots, then the placed cards in their slots, every empty slot outlined
 *  as a target (free placement), a hot slot under the finger, the locked slot on Expert, and main's row tags. */
function base(p: Phone, d: Draft, T: number, o: { hot?: { row: number; slot: number } | null; rowsT?: number; ended?: number; lock?: Lock; fresh?: { row: number; slot: number; k: number } } = {}): void {
  const s = state(d, T, o.ended ? { ended: o.ended, tick: 4500 } : {});
  drawFiveHands(p.ctx, s as never, p.size);
  const rows = rowsAt(d, o.rowsT ?? T);
  world(p, (ctx) => {
    rows.forEach((row, r) => {
      row.forEach((c, k) => {
        const b = slotBox(r, k);
        if (c >= 0) {
          const glow = o.fresh && o.fresh.row === r && o.fresh.slot === k ? o.fresh.k : 0;
          drawRealCard(ctx, c, b.x, b.y, ROW_CARD_W, ROW_CARD_H, { dim: o.ended === 2 ? 0.58 : 0, glow });
          return;
        }
        if (o.ended) return;
        const locked = o.lock && o.lock.row === r && o.lock.slot === k && T < o.lock.until;
        if (locked) {
          roundRect(ctx, b.x, b.y, ROW_CARD_W, ROW_CARD_H, 6);
          ctx.fillStyle = "rgba(4,12,8,0.6)";
          ctx.fill();
          padlock(ctx, b.x + ROW_CARD_W / 2, b.y + 34);
          ctx.save();
          ctx.fillStyle = "rgba(246,235,208,0.9)";
          ctx.font = `800 ${F11}px ${CARD_FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`OPENS T${o.lock!.until + 1}`, b.x + ROW_CARD_W / 2, b.y + 68);
          ctx.restore();
          return;
        }
        const hot = o.hot && o.hot.row === r && o.hot.slot === k;
        roundRect(ctx, b.x, b.y, ROW_CARD_W, ROW_CARD_H, 6);
        ctx.strokeStyle = hot ? "rgba(255,214,110,0.95)" : "rgba(255,214,110,0.3)";
        ctx.lineWidth = hot ? 2.5 : 1.5;
        ctx.stroke();
        if (hot) {
          ctx.fillStyle = "rgba(255,214,110,0.12)";
          ctx.fill();
        }
      });
      const h = fhRowHand(compact(row), 3);
      rowTag(ctx, slotBox(r, 0).y + ROW_CARD_H - 6, h.name, h.points);
    });
  });
}

function padlock(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.strokeStyle = "rgba(246,235,208,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - 6, 8, Math.PI, 0);
  ctx.stroke();
  roundRect(ctx, x - 12, y - 6, 24, 18, 3);
  ctx.fillStyle = "rgba(246,235,208,0.9)";
  ctx.fill();
  ctx.restore();
}

/** One turn's motion: k 0–1 (tap 0–0.12, the pick flies to its row 0.12–0.45, the pass flies to the line 0.45–0.7,
 *  the next pair deals 0.7–0.95). */
function turnAt(p: Phone, d: Draft, T: number, k: number, prompt = "PICK ONE", o: { lock?: Lock } = {}): void {
  const pickI = offerIndex(d, T);
  const passI = 1 - pickI;
  const pr = d.picks[T]!;
  const landed = k >= 0.45;
  const passed = k >= 0.7;
  base(p, d, T, { hot: k > 0.08 && !landed ? { row: pr.row, slot: pr.slot } : null, rowsT: landed ? T + 1 : T, fresh: landed ? { row: pr.row, slot: pr.slot, k: 1 - ease.span(k, 0.45, 0.75) } : undefined, lock: o.lock });
  const rowsNow = rowsAt(d, landed ? T + 1 : T);
  const sp = split(rowsNow, liveCol(rowsNow).points);
  world(p, (ctx) => {
    hud(ctx, sp.total, passed ? T + 1 : T, sp.made);
    discards(ctx, d, passed ? T + 1 : T);
    if (!passed) {
      pairZone(ctx, d, T, { hide: [...(k > 0.12 ? [pickI] : []), ...(k > 0.45 ? [passI] : [])], lit: k > 0.02 ? pickI : -1, prompt });
    } else {
      // The next pair turns up from the deck.
      const e = ease.out((k - 0.7) / 0.25);
      pairZone(ctx, d, T + 1, { hide: [0, 1], prompt: e >= 1 ? prompt : undefined, deckLeft: 52 - 5 - 2 * (T + 1) });
      offer(d, T + 1).forEach((c, i) => {
        const x = DECK.x + (pairX(i) - DECK.x) * e;
        const y = DECK.y + (PAIR_Y - DECK.y) * e;
        const w = DECK.w + (PAIR_W - DECK.w) * e;
        const h = DECK.h + (PAIR_H - DECK.h) * e;
        const flip = Math.abs(Math.cos(Math.PI * e));
        drawRealCard(ctx, e < 0.5 ? -1 : c, x + (w - w * flip) / 2, y, w, h, { down: e < 0.5, flipW: Math.max(0.05, flip), glow: e >= 1 ? 0.35 : 0 });
      });
    }
    // The tap.
    if (k < 0.2) touch(ctx, pairX(pickI) + PAIR_W / 2, PAIR_Y + PAIR_H * 0.55, ease.out(k / 0.08) * (1 - ease.span(k, 0.14, 0.2)));
    // The pick in flight to its row's next slot.
    if (k > 0.12 && !landed) {
      const e = ease.inOut((k - 0.12) / 0.33);
      const to = slotBox(pr.row, pr.slot);
      const x0 = pairX(pickI);
      const x = x0 + (to.x - x0) * e;
      const y = PAIR_Y + (to.y - PAIR_Y) * e - Math.sin(Math.PI * e) * 26;
      const w = PAIR_W + (ROW_CARD_W - PAIR_W) * e;
      const h = PAIR_H + (ROW_CARD_H - PAIR_H) * e;
      drawRealCard(ctx, pr.card, x, y, w, h, { glow: 1, lift: 1 });
      touch(ctx, x + w / 2, y + h * 0.55, 1);
    }
    // The pass in flight to the end of the line.
    if (k > 0.45 && !passed) {
      const e = ease.inOut((k - 0.45) / 0.25);
      const to = fhDiscardBox(T);
      const x0 = pairX(passI);
      const x = x0 + (to.x - x0) * e;
      const y = PAIR_Y + (to.y - PAIR_Y) * e;
      drawRealCard(ctx, pr.passed, x, y, PAIR_W + (FH_DISCARD_W - PAIR_W) * e, PAIR_H + (FH_DISCARD_H - PAIR_H) * e, { glow: 0.5 });
      if (e > 0.2) say(ctx, to.x + 30, to.y - 24, "PASSED", { size: 13, color: "rgba(246,235,208,0.95)", font: CARD_FONT });
    }
  });
}

/* ------------------------------------------------------------------ levels */

/** A row's open draw (Easy's live readout): "FLUSH DRAW 3/5", "STRAIGHT DRAW 3/5", or none. */
function drawOf(row: number[]): string | null {
  if (row.length < 2 || row.length >= 5) return null;
  if (new Set(row.map(suitOf)).size === 1) return `FLUSH DRAW ${row.length}/5`;
  const ranks = row.map(rankOf);
  if (new Set(ranks).size === row.length && Math.max(...ranks) - Math.min(...ranks) <= 4) return `STRAIGHT DRAW ${row.length}/5`;
  return null;
}

function levelPill(ctx: CanvasRenderingContext2D, text: string): void {
  pill(ctx, W - 8, 507, text, { size: 12, align: "right", bg: "rgba(8,16,10,0.78)", fg: "#F6EBD0", border: "rgba(255,214,110,0.6)", font: CARD_FONT });
}

/** Hard and Expert: only the last `shown` passed cards stay face up on the line (older ones turn over; the count and
 *  the unseen figure stay). Easy and Normal: every passed card face up. */
function discardsFaceDown(ctx: CanvasRenderingContext2D, d: Draft, n: number, shown: number): void {
  repaint(ctx, 650, 92);
  ctx.save();
  ctx.fillStyle = "rgba(246,235,208,0.72)";
  ctx.font = `700 14px ${CARD_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`PASSED ${n} · LAST ${shown} SHOWN`, 12, 667);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(246,235,208,0.5)";
  ctx.font = `700 12px ${CARD_FONT}`;
  ctx.fillText(`${52 - 5 - 2 * n} unseen`, W - 12, 667);
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const b = fhDiscardBox(i);
    const up = i >= n - shown;
    drawRealCard(ctx, up ? d.picks[i]!.passed : -1, b.x, b.y, FH_DISCARD_W, FH_DISCARD_H, { down: !up, dim: i === n - 1 || !up ? 0 : 0.5, glow: i === n - 1 ? 0.45 : 0 });
  }
}

function levelFrame(p: Phone, d: Draft, level: "easy" | "normal" | "hard" | "expert", lock?: Lock): void {
  const T = d.turn;
  base(p, d, T, { lock: level === "expert" ? lock : undefined });
  const rows = rowsAt(d, T);
  const sp = split(rows, liveCol(rows).points);
  world(p, (ctx) => {
    hud(ctx, sp.total, T, sp.made);
    if (level === "hard") discardsFaceDown(ctx, d, T, 6);
    else if (level === "expert") discardsFaceDown(ctx, d, T, 3);
    else discards(ctx, d, T);
    pairZone(ctx, d, T, { prompt: "PICK ONE" });
    const secs = { easy: 90, normal: 75, hard: 60, expert: 50 }[level];
    levelPill(ctx, `${level.toUpperCase()} · ${secs} s`);
    if (level === "easy") {
      ctx.save();
      ctx.fillStyle = "rgba(246,235,208,0.75)";
      ctx.font = `800 12px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("NEXT", 362, 548);
      ctx.restore();
      offer(d, T + 1).forEach((c, i) => drawRealCard(ctx, c, 318 + i * 46, 558, 42, 62, { dim: 0.45 }));
      rows.forEach((row, r) => {
        const dr = drawOf(compact(row));
        if (!dr || fhRowHand(compact(row), 3).points > 0) return;
        pill(ctx, W / 2, slotBox(r, 0).y + ROW_CARD_H - 17, dr, { size: 12, bg: "rgba(8,16,10,0.82)", fg: "#BFF5D6", border: "rgba(120,230,170,0.7)", font: CARD_FONT });
      });
    }
  });
}

/** The rival mini-view (race, ghost, live): their 5 × 5 table shrunk, made rows marked gold, their last card ringed,
 *  their best column so far outlined, and their live score. Same room deck, so the same pairs: only picks and slots differ. */
function rivalPanel(ctx: CanvasRenderingContext2D, r: Draft, T: number): number {
  const rows = rowsAt(r, T);
  const sp = split(rows, liveCol(rows).points);
  const lc = liveCol(rows);
  const x0 = 302, y0 = 506, w = 106, h = 140;
  roundRect(ctx, x0, y0, w, h, 8);
  ctx.fillStyle = "rgba(6,14,9,0.82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(140,200,255,0.75)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.font = `900 12px ${CARD_FONT}`;
  ctx.fillStyle = "#BFE3FF";
  ctx.textAlign = "left";
  ctx.fillText("SAM", x0 + 7, y0 + 12);
  ctx.textAlign = "right";
  ctx.fillStyle = "#FFE7A3";
  ctx.fillText(String(sp.total), x0 + w - 7, y0 + 12);
  const cw = 17, ch = 17, gx = 2, gy = 2;
  const gx0 = x0 + (w - (5 * cw + 4 * gx)) / 2;
  const gy0 = y0 + 24;
  const last = r.picks[T - 1]!;
  rows.forEach((row, ri) => {
    const made = fhRowHand(compact(row), 3).points > 0;
    if (made) {
      roundRect(ctx, gx0 - 4, gy0 + ri * (ch + gy) + 2, 2, ch - 4, 1);
      ctx.fillStyle = "#f2c75c";
      ctx.fill();
    }
    row.forEach((c, k) => {
      const x = gx0 + k * (cw + gx);
      const y = gy0 + ri * (ch + gy);
      roundRect(ctx, x, y, cw, ch, 3);
      if (c < 0) {
        ctx.strokeStyle = "rgba(255,214,110,0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        return;
      }
      ctx.fillStyle = "#f6efe0";
      ctx.fill();
      ctx.fillStyle = isRed(c) ? "#c4283a" : "#1d1d24";
      ctx.font = `900 ${F11}px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(RANK_LABELS[rankOf(c)]!, x + cw / 2, y + ch / 2 + 1);
      if (ri === last.row && k === last.slot) {
        roundRect(ctx, x - 1.5, y - 1.5, cw + 3, ch + 3, 4);
        ctx.strokeStyle = "#8CD0FF";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
  });
  if (lc.k >= 0) {
    roundRect(ctx, gx0 + lc.k * (cw + gx) - 2, gy0 - 2, cw + 4, 5 * ch + 4 * gy + 4, 4);
    ctx.strokeStyle = "rgba(255,214,110,0.9)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.font = `800 ${F11}px ${CARD_FONT}`;
  ctx.fillStyle = "rgba(246,235,208,0.85)";
  ctx.textAlign = "center";
  ctx.fillText(`${sp.made}/5 MADE · ${sp.twoPair} BIG`, x0 + w / 2, y0 + h - 12);
  ctx.restore();
  return sp.total;
}

/* ------------------------------------------------------------------ frames */

/** Waits for the header picture (the kit draws it as an <img>). */
async function headerReady(p: Phone): Promise<void> {
  const img = p.root.querySelector(".hdr img") as HTMLImageElement;
  if (!img.complete || !img.naturalWidth) await img.decode().catch(() => undefined);
}

function hideScore(p: Phone): void {
  // Main's header for Five Hands shows no score (the table's POINTS chip does): no number, no fine line.
  lastPhone = p;
  for (const sel of [".hdr .score", ".hdr .track"]) (p.root.querySelector(sel) as HTMLElement).style.display = "none";
}

/** Main's buzzer plaque (drawFiveHandsFinish), drawn settled. */
function plaque(p: Phone, s: { rows: number[][]; rev: number }, value: number): void {
  const hands = s.rows.map((row) => fhRowHand(row, s.rev));
  const best = hands.reduce((b, h) => (h.points > b.points ? h : b), { points: 0, name: "" });
  const made = hands.filter((h) => h.points > 0).length;
  tableFinish(p.ctx, p.size.width, p.size.height, 5000, { count: { value, after: " POINTS" }, line: made === 1 ? "1 HAND MADE" : `${made} HANDS MADE`, chips: best.points > 0 ? [{ label: "Best hand", value: best.name.toUpperCase() }] : [] }, true);
}

export async function draw(frame: FrameId, k: { t: number; data: any }): Promise<unknown> {
  const out = drawSync(frame, k);
  await headerReady(lastPhone!);
  return out;
}
let lastPhone: Phone | null = null;

function drawSync(frame: FrameId, k: { t: number; data: any }): unknown {
  const { today, news } = k.data;
  const runT = (s: { tick: number }, secs = 60) => 1 - s.tick / (secs * 60);
  if (frame.startsWith("today-")) {
    const s = { "today-play": today.play, "today-moment": today.moment, "today-win": today.win, "today-loss": today.loss }[frame as "today-play"];
    const p = phone({ game: "fivehands", time: frame === "today-loss" ? 0 : runT(s) });
    hideScore(p);
    drawFiveHands(p.ctx, s, p.size);
    if (frame === "today-moment") {
      world(p, (ctx) => {
        // Today's moment: the card is yours, whatever it is; the one beside it goes to the opponents unseen as a choice.
        say(ctx, W / 2, 502, "YOUR CARD: NO CHOICE", { size: 14, color: "#FFB4BF", font: CARD_FONT });
        const b = fhDiscardBox(s.turn);
        arrow(ctx, b.x + 96, 654, b.x + FH_DISCARD_W + 4, b.y + 8, { color: "rgba(255,180,190,0.95)", width: 2, dash: [5, 4] });
        say(ctx, b.x + 100, 650, "theirs, already turned", { size: 12, color: "rgba(255,200,205,0.95)", font: CARD_FONT, weight: 700, align: "left" });
      });
    }
    if (frame === "today-loss") plaque(p, s, fhPointsShown(s));
    return { tick: s.tick, turn: s.turn };
  }
  if (frame === "new-play") {
    const d = news.strong as Draft;
    const T = 12;
    const p = phone({ game: "fivehands", time: 1 - (600 + T * 150) / 4500 });
    hideScore(p);
    turnAt(p, d, T, 0.02);
    return { T };
  }
  if (frame === "new-signature") {
    const d = news.strong as Draft;
    const T = 9;
    const p = phone({ game: "fivehands", time: 1 - (600 + T * 150) / 4500 });
    hideScore(p);
    // The pick on its way to the slot the player chose (any open slot); the pass waits to go to the line.
    turnAt(p, d, T, 0.36);
    world(p, (ctx) => {
      const passI = 1 - offerIndex(d, T);
      const to = fhDiscardBox(T);
      const x0 = pairX(passI);
      arrow(ctx, x0 + PAIR_W + 6, PAIR_Y + PAIR_H * 0.7, to.x + FH_DISCARD_W + 6, to.y + 6, { color: "rgba(246,235,208,0.85)", width: 2, dash: [5, 5], curve: -0.35 });
      say(ctx, x0 + PAIR_W + 10, PAIR_Y + 30, "the other one:", { size: 12, color: "rgba(246,235,208,0.95)", font: CARD_FONT, weight: 700, align: "left" });
      say(ctx, x0 + PAIR_W + 10, PAIR_Y + 48, "to the line", { size: 12, color: "rgba(246,235,208,0.95)", font: CARD_FONT, weight: 700, align: "left" });
    });
    return { T };
  }
  if (frame === "new-win") {
    const d = news.strong as Draft;
    const col = news.col as { k: number; points: number; name: string };
    const s = state(d, 20, { turn: 20, ended: 1, pick: col.k, pickTick: 4000, tick: 4000, finishTick: 4000 }, true);
    const sp = split(d.rows, col.points);
    const p = phone({ game: "fivehands", time: 1 - 4000 / 4500 });
    hideScore(p);
    drawFiveHands(p.ctx, s as never, p.size);
    world(p, (ctx) => {
      hud(ctx, sp.total, 19, sp.made);
      discards(ctx, d, 20);
      say(ctx, W / 2, 586, `${sp.total} POINTS`, { size: 24, color: "#FFE7A3", font: CARD_FONT, weight: 900 });
      say(ctx, W / 2, 614, `ROWS ${sp.parts.rows} · COLUMN ${sp.parts.col} · TWO PAIR+ ${sp.parts.two}`, { size: 13, color: "rgba(246,235,208,0.95)", font: CARD_FONT, weight: 800 });
    });
    return { split: sp };
  }
  if (frame === "new-loss") {
    const d = news.poor as Draft;
    // On the buzzer the best column as it stands counts (no pick to make).
    const sp = split(d.rows, liveCol(d.rows).points);
    const p = phone({ game: "fivehands", time: 0 });
    hideScore(p);
    base(p, d, d.turn, { ended: 2 });
    world(p, (ctx) => {
      hud(ctx, sp.total, d.turn - 1, sp.made);
      discards(ctx, d, d.turn);
    });
    plaque(p, { rows: d.rows.map(compact), rev: 3 }, sp.total);
    return { split: sp };
  }
  if (frame === "new-rival") {
    const d = news.strong as Draft;
    const r = news.rival as Draft;
    const T = 12;
    const p = phone({ game: "fivehands", time: 1 - (600 + T * 150) / 4500 });
    hideScore(p);
    turnAt(p, d, T, 0.02);
    let rival = 0;
    world(p, (ctx) => (rival = rivalPanel(ctx, r, T + 1)));
    return { T, rival };
  }
  if (frame.startsWith("lv-")) {
    const level = frame.slice(3) as "easy" | "normal" | "hard" | "expert";
    const d = news.lv[level] as Draft;
    const secs = { easy: 90, normal: 75, hard: 60, expert: 50 }[level];
    const p = phone({ game: "fivehands", time: 1 - (600 + d.turn * 150) / (secs * 60) });
    hideScore(p);
    levelFrame(p, d, level, news.lock as Lock);
    return { turn: d.turn };
  }
  // The clip: three turns of the draft, 2.5 s each after a short look at the first pair.
  const d = news.strong as Draft;
  const T0 = 8;
  const t = k.t;
  const c = Math.min(2, Math.floor(Math.max(0, t - 0.5) / 2.5));
  const T = T0 + c;
  const kk = t < 0.5 ? 0 : Math.min(1, (t - 0.5 - 2.5 * c) / 2.5 / 0.96);
  const p = phone({ game: "fivehands", time: 1 - (600 + T * 150 + kk * 150) / 4500 });
  hideScore(p);
  turnAt(p, d, T, kk);
  return { T, kk };
}
