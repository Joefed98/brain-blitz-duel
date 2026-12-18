/**
 * Summit (`tripeaks`): today's frames drawn by main's own renderer from real bot runs (tripeaksRev 7), and the new
 * version, "faint ranks + one reserve card": the same real states with every covered card's rank shown faintly on its
 * back, a third well (the reserve) between the stock and the discard that holds one parked card, the solver's par run in
 * the HUD, and the signature (a run read through faint ranks, bridged by the reserve). The bottom panel is re-laid as
 * three wells (the felt repainted from main's own felt, the cards from main's own art).
 * Mockups only (display drawn over the live renderer; the new rules are a proposal, tripeaksRev 8).
 */
import { arrow, glow, phone, pill, rr, say, type FrameId } from "../kit";
import { drawTripeaks, tpCardBox, tpNewView, TP_CARD_W, TP_DISCARD_X, TP_FLAME_Y, TP_PILE_H, TP_PILE_W, TP_PILE_Y, TP_STOCK_X, TP_WORLD_H, TP_WORLD_W } from "@/lib/arcade/cards/tripeaks.renderer";
import { tpCoveredBy, tpFree, tripeaksGameAt, TP_CARDS, TP_STOCK, type TpState } from "@/lib/arcade/cards/tripeaks";
import { drawRealCard, drawTableFelt, preloadRealArt, realArtReady } from "@/lib/arcade/cards/realArt.renderer";
import { tableSlot } from "@/lib/arcade/cards/table.renderer";
import { CARD_FONT } from "@/lib/arcade/cards/cards.renderer";
import { isRed, rankOf, RANK_LABELS } from "@/lib/arcade/cards/cards";

type Run = { rev: number; puzzle: { level?: string }; states: Record<string, TpState>; lastTick: number; runTicks: number };
type Data = Record<"near" | "stuck" | "flaw" | "easy" | "hard" | "expert", Run>;

/** The world as the live stage draws it: 390 wide, the world's own aspect (727 tall), the frame's wood under it. */
const WORLD_CSS_H = Math.round((390 * TP_WORLD_H) / TP_WORLD_W);

export async function preload(): Promise<void> {
  preloadRealArt(["cards", "felt"]);
  for (let i = 0; i < 200 && !(realArtReady("cards") && realArtReady("felt")); i++) await new Promise((r) => setTimeout(r, 25));
}

const ticksOf = (r: Run) => Object.keys(r.states).map(Number).sort((a, b) => a - b);
/** The kept state at or just before `tick`. */
function at(r: Run, tick: number): TpState {
  let best = ticksOf(r)[0]!;
  for (const t of ticksOf(r)) if (t <= tick) best = t;
  return r.states[best]!;
}
const last = (r: Run) => r.states[r.lastTick]!;

function scoreOf(r: Run, s: TpState): number {
  try {
    return tripeaksGameAt(r.rev, r.puzzle.level ?? null).score(s);
  } catch {
    return 0;
  }
}

/** The proposed tripeaksRev 8 score: cards 110, stock under par 55, longest run 35. Stock under par lands on a clear
 *  and only then (Joe's review, 18 Dec 2026); cards and longest run tick live, so the race strip still moves. */
const LIMIT: Record<string, number> = { easy: 23, normal: 23, hard: 18, expert: 14 };
export function score8(r: Run, s: TpState): { cards: number; stock: number; run: number; total: number } {
  const cleared = Math.min(28, s.clearedCount);
  const cards = Math.floor((110 * cleared) / 28);
  const run = Math.min(35, Math.floor((35 * s.bestRun) / 10));
  const limit = LIMIT[r.puzzle.level ?? "normal"] ?? 23;
  const par = s.stockPar ?? 12;
  const value = s.turns <= par ? 55 : Math.max(0, Math.floor((55 * (limit - s.turns)) / (limit - par)));
  // Joe's review (18 Dec 2026): stock under par shows and counts only after a clear; no provisional points before it.
  const stock = s.ended === 1 ? value : 0;
  return { cards, stock, run, total: cards + stock + run };
}

interface Look {
  /** Faint ranks: on every covered card, or only one layer deep (cards whose every covering card is face up). */
  faint?: "all" | "one";
  /** Stock cards shown faint (0: none). */
  peek?: number;
  /** The par run readout on the run line. */
  parRun?: boolean;
  level?: string;
  /** Draw the finish plaque (the live stage's view) for an ended run. */
  plaque?: boolean;
  /** The new bottom panel: stock, reserve, discard. `reserve` is the parked card (-1: empty); `moving` draws a card
   *  on its way (world box) over everything. */
  wells?: { reserve: number; reserveGlow?: number; peek?: number; shut?: boolean; moving?: { card: number; x: number; y: number } | null };
}

/** Builds the phone and draws the state with main's renderer, then the new look's layer when asked. */
function frame(r: Run, s: TpState, look: Look = {}) {
  const isNew = !!(look.wells || look.faint || look.parRun);
  const p = phone({ game: "tripeaks", score: isNew ? score8(r, s).total : scoreOf(r, s), time: Math.max(0, 1 - s.tick / r.runTicks) });
  const { ctx } = p;
  // Under the world: the game frame's wood running on to the screen's foot, as the live screen shows it.
  const g = ctx.createLinearGradient(0, WORLD_CSS_H, 0, p.size.height);
  g.addColorStop(0, "#2d1f15");
  g.addColorStop(0.85, "#1e1912");
  g.addColorStop(1, "#1a201b");
  ctx.fillStyle = g;
  // The live stage fits the world (fitWorld): on a 390 × 844 phone it is 390 wide; on a shorter phone it fits the
  // height and sits centred on the wood. Everything after this draws in the 390-wide units, scaled by `k`.
  const k = Math.min(p.size.width / 390, p.size.height / ((390 * TP_WORLD_H) / TP_WORLD_W));
  if (k < 1) {
    textFloor(ctx);
    ctx.fillRect(0, 0, p.size.width, p.size.height);
    ctx.translate((p.size.width - 390 * k) / 2, 0);
    ctx.scale(k, k);
  } else ctx.fillRect(0, WORLD_CSS_H - 2, 390, p.size.height - WORLD_CSS_H + 2);
  const size = { width: 390, height: WORLD_CSS_H };
  drawTripeaks(ctx, s, size, look.plaque && !look.wells ? tpNewView() : undefined);
  const world = () => {
    ctx.save();
    ctx.scale(size.width / TP_WORLD_W, size.height / TP_WORLD_H);
  };
  if (look.wells) {
    world();
    drawWells(ctx, s, look.wells);
    ctx.restore();
  }
  if (look.faint || look.peek || look.parRun || look.level) {
    world();
    if (look.faint) drawFaintRanks(ctx, s, look.faint);
    if (look.peek && !look.wells) drawStockPeek(ctx, s, look.peek);
    if (look.parRun) drawParRun(ctx);
    if (look.level) pill(ctx, TP_WORLD_W / 2, TP_FLAME_Y + 20, look.level, { size: 13, bg: "rgba(7,7,10,0.72)", fg: "#f6ebd0", border: "rgba(246,235,208,0.35)" });
    ctx.restore();
  }
  return { p, ctx, world, size };
}

/** On a shorter phone the fitted world shrinks its labels: any text that would land under 10 px on screen is drawn at
 *  10 px instead (only when the world is scaled below 390 wide; the 390 × 844 frames are untouched). */
function textFloor(ctx: CanvasRenderingContext2D): void {
  const c = ctx as CanvasRenderingContext2D & { __floored?: boolean };
  if (c.__floored) return;
  c.__floored = true;
  for (const name of ["fillText", "strokeText"] as const) {
    const real = ctx[name].bind(ctx) as (...a: unknown[]) => void;
    (ctx as unknown as Record<string, unknown>)[name] = (...a: unknown[]) => {
      const m = ctx.getTransform();
      const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) / (window.devicePixelRatio || 1);
      const px = Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? NaN);
      if (!(px * scale < 10.2)) return real(...a);
      const font = ctx.font;
      ctx.font = font.replace(/(\d+(?:\.\d+)?)px/, `${Math.ceil((10.2 / scale) * 10) / 10}px`);
      real(...a);
      ctx.font = font;
    };
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/**
 * An ended run as the live stage shows it a moment after the end: the state before, then the end, so the shared effects
 * layer sees the change (CLEARED!, the family plaque), then the end again once the plaque has settled.
 */
async function settled(r: Run, s: TpState, look: Look, ms: number) {
  const before = at(r, s.tick - 1);
  frame(r, before, { plaque: look.plaque });
  frame(r, s, { plaque: look.plaque });
  await sleep(ms);
  return frame(r, s, look);
}

/* ---------------------------------------------------------------- the reserve: three wells */

/** The new panel's wells (world units): three equal wells, 112 × 166 (105 × 156 CSS px on a 390 phone, well over 44). */
export const WELL = { w: 112, h: 166, y: TP_PILE_Y + 4, stock: 18, reserve: 151, discard: 284 } as const;
const wellBox = (k: "stock" | "reserve" | "discard") => ({ x: WELL[k], y: WELL.y, w: WELL.w, h: WELL.h });
export const RESERVE_CENTRE = { x: WELL.reserve + WELL.w / 2, y: WELL.y + 30 };
const WELL_DISCARD = { x: WELL.discard + WELL.w / 2, y: WELL.y + 30 };

let feltCache: HTMLCanvasElement | null = null;
/** Main's own felt (the image the table is drawn from), drawn once at the world's scale, to repaint the panel. */
function felt(ctx: CanvasRenderingContext2D, lv: boolean): HTMLCanvasElement {
  if (feltCache) return feltCache;
  const dpr = window.devicePixelRatio || 1;
  const c = document.createElement("canvas");
  c.width = Math.round(390 * dpr);
  c.height = Math.round(WORLD_CSS_H * dpr);
  const x = c.getContext("2d")!;
  x.scale((390 * dpr) / TP_WORLD_W, (WORLD_CSS_H * dpr) / TP_WORLD_H);
  drawTableFelt(x, TP_WORLD_W, TP_WORLD_H, lv ? TP_WORLD_H - 81 : TP_WORLD_H - 7);
  void ctx;
  feltCache = c;
  return c;
}

/** One higher or lower, Ace and King wrapping unless the level says no. */
const plays1 = (card: number, top: number, noWrap?: number) => {
  const d = Math.abs(rankOf(card) - rankOf(top));
  return d === 1 || (!noWrap && d === 12);
};

function drawWells(ctx: CanvasRenderingContext2D, s: TpState, w: NonNullable<Look["wells"]>): void {
  // Repaint the panel's felt (main's felt image) over today's two wells.
  const top = TP_PILE_Y - 40;
  const bottom = TP_PILE_Y + TP_PILE_H + 26;
  const f = felt(ctx, !!s.lv);
  const sy = f.height / TP_WORLD_H;
  ctx.drawImage(f, 0, top * sy, f.width, (bottom - top) * sy, 0, top, TP_WORLD_W, bottom - top);
  const left = TP_STOCK - s.stockPos;
  const label = (text: string, k: "stock" | "reserve" | "discard", strong = false) => {
    ctx.save();
    ctx.fillStyle = strong ? "rgba(200,243,255,0.95)" : "rgba(246,235,208,0.75)";
    ctx.font = `700 14px ${CARD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, WELL[k] + WELL.w / 2, WELL.y - 16);
    ctx.restore();
  };
  label(`STOCK ${left}`, "stock");
  label("RESERVE", "reserve", true);
  label("DISCARD", "discard");
  for (const k of ["stock", "reserve", "discard"] as const) {
    const b = wellBox(k);
    tableSlot(ctx, b.x - 6, b.y - 6, b.w + 12, b.h + 12);
  }
  // Stock: up to three backs.
  if (left > 0) for (let k = Math.min(3, left) - 1; k >= 0; k--) drawRealCard(ctx, -1, WELL.stock + k * 2, WELL.y - k * 2, WELL.w, WELL.h, { down: true });
  else tableSlot(ctx, WELL.stock, WELL.y, WELL.w, WELL.h, -1, "EMPTY");
  if (w.peek && left > 0) {
    for (let k = 0; k < Math.min(w.peek, left); k++) chip(ctx, WELL.stock + 7, WELL.y + 7 + k * 30, label2(s.stock[s.stockPos + k]!), { alpha: 1 - k * 0.18 });
    ctx.save();
    ctx.font = `700 12px ${CARD_FONT}`;
    ctx.fillStyle = "rgba(246,235,208,0.75)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(w.peek > 1 ? "NEXT 3" : "NEXT", WELL.stock + 42, WELL.y + 20);
    ctx.restore();
  }
  // Reserve: the parked card, lit cyan while it plays on the discard; empty, the well's own words.
  ctx.save();
  ctx.strokeStyle = "rgba(160,232,255,0.75)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  rr(ctx, WELL.reserve - 6, WELL.y - 6, WELL.w + 12, WELL.h + 12, 10);
  ctx.stroke();
  ctx.restore();
  if (w.reserve >= 0) {
    const lit = w.reserveGlow ?? (plays1(w.reserve, s.top, s.noWrap) ? 1 : 0);
    drawRealCard(ctx, w.reserve, WELL.reserve, WELL.y, WELL.w, WELL.h, { glow: lit * 0.8 });
  } else {
    ctx.save();
    ctx.fillStyle = "rgba(200,243,255,0.7)";
    ctx.font = `800 13px ${CARD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(w.shut ? "SHUT TILL" : "PARK ONE", WELL.reserve + WELL.w / 2, WELL.y + WELL.h / 2 - 9);
    ctx.fillText(w.shut ? "NEXT STOCK" : "CARD", WELL.reserve + WELL.w / 2, WELL.y + WELL.h / 2 + 9);
    ctx.restore();
  }
  // Discard.
  drawRealCard(ctx, s.top, WELL.discard, WELL.y, WELL.w, WELL.h, {});
  if (w.moving) drawRealCard(ctx, w.moving.card, w.moving.x, w.moving.y, 78, 115, { glow: 0.6, lift: 1 });
}
const label2 = (card: number) => rankOf(card);

/** A face-down card (not cleared, not free). */
const covered = (s: TpState, i: number) => !s.cleared[i] && !tpFree(s, i);
/** One layer deep: every card covering it is face up (free) or gone. */
const oneDeep = (s: TpState, i: number) => tpCoveredBy(i).every((c) => s.cleared[c] || tpFree(s, c));

/** The faint rank chip on a card back's top-left corner (world units): dark glass, the rank in low-contrast cream. */
function chip(ctx: CanvasRenderingContext2D, x: number, y: number, rank: number, o: { alpha?: number; ring?: string; strong?: boolean } = {}): void {
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  rr(ctx, x, y, 30, 26, 7);
  ctx.fillStyle = "rgba(9,12,24,0.66)";
  ctx.fill();
  ctx.strokeStyle = o.ring ?? "rgba(246,235,208,0.22)";
  ctx.lineWidth = o.ring ? 2.2 : 1;
  ctx.stroke();
  ctx.font = `800 16px 'Archivo', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = o.strong ? "rgba(246,235,208,0.98)" : "rgba(232,224,205,0.74)";
  ctx.fillText(RANK_LABELS[rank] ?? "", x + 15, y + 13.5);
  ctx.restore();
}
const label = (card: number) => rankOf(card);

function drawFaintRanks(ctx: CanvasRenderingContext2D, s: TpState, depth: "all" | "one", ring?: Set<number>): void {
  for (let i = 0; i < TP_CARDS; i++) {
    if (!covered(s, i)) continue;
    if (depth === "one" && !oneDeep(s, i)) continue;
    const b = tpCardBox(i, TP_CARD_W);
    chip(ctx, b.x + 4, b.y + 5, label(s.tab[i]!), { ring: ring?.has(i) ? "#ff6b6b" : undefined });
  }
}

/** The stock's next card(s), faint, on the stock's top card. */
function drawStockPeek(ctx: CanvasRenderingContext2D, s: TpState, n: number): void {
  const left = TP_STOCK - s.stockPos;
  for (let k = 0; k < Math.min(n, left); k++) chip(ctx, TP_STOCK_X + 7, TP_PILE_Y + 7 + k * 30, label(s.stock[s.stockPos + k]!), { alpha: 1 - k * 0.18 });
  if (left > 0) {
    ctx.save();
    ctx.font = `700 12px 'Archivo', sans-serif`;
    ctx.fillStyle = "rgba(246,235,208,0.7)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(n > 1 ? "NEXT 3" : "NEXT", TP_STOCK_X + 42, TP_PILE_Y + 20);
    ctx.restore();
  }
}

/** The solver's par run on the run line's right (cream, not gold: it is a target, not a reward). */
function drawParRun(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.font = `800 14px 'Archivo', sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(225,255,230,0.85)";
  ctx.fillText("PAR RUN 10", TP_WORLD_W - 22, TP_FLAME_Y);
  ctx.restore();
}

/** The perfect run's plays in order: [tick, peak index] (stock turns are skipped). */
function plays(r: Run): { tick: number; i: number; run: number }[] {
  const out: { tick: number; i: number; run: number }[] = [];
  let prev: TpState | null = null;
  for (const t of ticksOf(r)) {
    const s = r.states[t]!;
    if (prev && s.clearedCount > prev.clearedCount) out.push({ tick: t, i: s.lastPlay, run: s.run });
    prev = s;
  }
  return out;
}

const centre = (i: number) => {
  const b = tpCardBox(i, TP_CARD_W);
  return { x: b.x + 19, y: b.y + 18 };
};
const DISCARD = WELL_DISCARD;

/** The planned run: a light path from the discard through the cards still to come (the reserved card from the reserve
 *  well), numbered with the run they make. */
function drawPlan(ctx: CanvasRenderingContext2D, steps: { i: number; run: number }[], done: number, reveal = 1, reserved = -1): void {
  const pos = (i: number) => {
    if (i === reserved) return { node: { x: RESERVE_CENTRE.x, y: RESERVE_CENTRE.y + 40 }, aim: RESERVE_CENTRE };
    const c = centre(i);
    return { node: { x: c.x, y: c.y + 28 }, aim: c };
  };
  let from = DISCARD;
  const shown = Math.max(0, Math.min(steps.length, Math.ceil(steps.length * reveal)));
  ctx.save();
  for (let k = 0; k < shown; k++) {
    const to = pos(steps[k]!.i).aim;
    const lit = k < done;
    arrow(ctx, from.x, from.y, to.x, to.y, { color: lit ? "#ffe7a6" : "rgba(160,232,255,0.9)", width: lit ? 3 : 2.4, dash: lit ? undefined : [7, 6], head: k === shown - 1 ? 9 : 0.1, curve: 0.08 });
    from = to;
  }
  for (let k = 0; k < shown; k++) {
    const c = pos(steps[k]!.i).node;
    const lit = k < done;
    const res = steps[k]!.i === reserved;
    ctx.beginPath();
    ctx.arc(c.x, c.y, res ? 14 : 11, 0, Math.PI * 2);
    ctx.fillStyle = lit ? "#ffe7a6" : "rgba(10,30,52,0.94)";
    ctx.fill();
    ctx.strokeStyle = lit ? "#ffc85a" : "rgba(160,232,255,0.95)";
    ctx.lineWidth = res ? 2.5 : 1.5;
    ctx.stroke();
    ctx.font = `800 ${res ? 14 : 12}px 'Archivo', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = lit ? "#2a1608" : "#c8f3ff";
    ctx.fillText(String(steps[k]!.run), c.x, c.y + 0.5);
  }
  ctx.restore();
}

/** The perfect run's longest run: its plays (the run's first card to its last). */
function bigRun(r: Run) {
  const ps = plays(r);
  const top = Math.max(...ps.map((p) => p.run));
  const end = ps.findIndex((p) => p.run === top);
  let start = end;
  while (start > 0 && ps[start - 1]!.run === ps[start]!.run - 1) start--;
  return ps.slice(start, end + 1);
}

/** How many face-down cards a card covers right now. */
const coversDown = (s: TpState, i: number) => {
  let n = 0;
  for (let j = 0; j < TP_CARDS; j++) if (covered(s, j) && tpCoveredBy(j).includes(i)) n++;
  return n;
};

/** Parks card i in the reserve: it leaves the peaks (what it covered may turn face up); the discard, the run and the
 *  cleared count are unchanged (a reserved card is cleared only when it plays). */
function park(s: TpState, i: number): TpState {
  const cleared = s.cleared.slice();
  cleared[i] = 1;
  return { ...s, cleared };
}

/** A face-up card worth parking now: free, not playable on the discard, over a face-down card (lowest index first). */
function parkable(s: TpState, not: (i: number) => boolean = () => false): number {
  for (let i = 0; i < TP_CARDS; i++) if (!s.cleared[i] && tpFree(s, i) && !plays1(s.tab[i]!, s.top, s.noWrap) && coversDown(s, i) > 0 && !not(i)) return i;
  for (let i = 0; i < TP_CARDS; i++) if (!s.cleared[i] && tpFree(s, i) && !plays1(s.tab[i]!, s.top, s.noWrap) && !not(i)) return i;
  return -1;
}

/** The signature's set-up on the perfect line: three cards into its longest run, the card of the run's rest that is face
 *  up now and lies over a face-down card is parked; the line stays legal (parking only uncovers sooner) and that card
 *  plays from the reserve at its turn. */
function signature(d: Data) {
  const run = bigRun(d.flaw);
  const now = run[2]!;
  const s0 = at(d.flaw, now.tick);
  const rest = run.slice(3);
  // Not the very next card (that one plays at once): one later in the run, face up now, over a face-down card.
  const later = rest.slice(1);
  const pick = later.find((p) => tpFree(s0, p.i) && coversDown(s0, p.i) > 0) ?? later.find((p) => tpFree(s0, p.i))!;
  return { run, now, s0, rest, reserved: pick.i, card: s0.tab[pick.i]! };
}

/** The family plaque band (the live stage's finish) drawn on its own canvas, settled, for pasting over the new panel. */
async function plaqueBand(r: Run, s: TpState): Promise<HTMLCanvasElement> {
  const dpr = window.devicePixelRatio || 1;
  const c = document.createElement("canvas");
  c.width = Math.round(390 * dpr);
  c.height = Math.round(WORLD_CSS_H * dpr);
  const x = c.getContext("2d")!;
  x.scale(dpr, dpr);
  const size = { width: 390, height: WORLD_CSS_H };
  drawTripeaks(x, at(r, s.tick - 1), size, tpNewView());
  drawTripeaks(x, s, size, tpNewView());
  await sleep(1600);
  x.clearRect(0, 0, 390, WORLD_CSS_H);
  drawTripeaks(x, s, size, tpNewView());
  return c;
}
/** The plaque's band (CSS px of the world canvas). */
const BAND = { top: 262, bottom: 470 };

export async function draw(f: FrameId, k: { t: number; data: unknown }): Promise<unknown> {
  const d = k.data as Data;
  const NORMAL: Look = { faint: "all", parRun: true };
  switch (f) {
    case "today-play":
      frame(d.near, at(d.near, 600));
      return;
    case "today-moment": {
      // Today's dead end: the stock nearly spent, the peaks' tops still backs; nothing tells you what is under them.
      const s = at(d.stuck, d.stuck.lastTick - 150);
      frame(d.stuck, s);
      return { tick: s.tick };
    }
    case "today-win":
      await settled(d.flaw, last(d.flaw), { plaque: true }, 700);
      return;
    case "today-loss":
      await settled(d.stuck, last(d.stuck), { plaque: true }, 1600);
      return;
    case "new-play": {
      const s0 = at(d.near, 600);
      const i = parkable(s0);
      const s = park(s0, i);
      frame(d.near, s, { ...NORMAL, wells: { reserve: s0.tab[i]! } });
      return { parked: i };
    }
    case "new-signature": {
      const g = signature(d);
      const s = park(g.s0, g.reserved);
      const { ctx, world } = frame(d.flaw, s, { ...NORMAL, wells: { reserve: g.card, reserveGlow: 0 } });
      world();
      drawPlan(ctx, g.rest, 0, 1, g.reserved);
      
      pill(ctx, TP_WORLD_W / 2, TP_FLAME_Y + 20, `PARKED THE ${RANK_LABELS[rankOf(g.card)]} · ${g.rest.length} MORE IN SIGHT · RUN ${g.run.length}`, { size: 13, bg: "rgba(7,7,10,0.8)", fg: "#c8f3ff", border: "rgba(160,232,255,0.6)" });
      ctx.restore();
      return { reserved: g.reserved };
    }
    case "new-win": {
      const s = last(d.flaw);
      const { ctx, world } = await settled(d.flaw, s, { plaque: true, parRun: true, wells: { reserve: -1 } }, 700);
      world();
      pill(ctx, TP_WORLD_W / 2, TP_FLAME_Y + 20, `RUN ${s.bestRun} (PAR RUN 10) · ${s.turns} STOCK CARDS, PAR ${s.stockPar}`, { size: 13, bg: "rgba(7,7,10,0.8)", fg: "#ffe7a6", border: "rgba(255,200,90,0.7)" });
      ctx.restore();
      return;
    }
    case "new-loss": {
      // The stuck end with the reserve full: the parked card never played. Every rank was in sight: the cards left are
      // ringed, and the line names the mistake.
      const s0 = last(d.stuck);
      const i = parkable(s0);
      const s = park(s0, i);
      const band = await plaqueBand(d.stuck, s0);
      const left = new Set<number>();
      for (let j = 0; j < TP_CARDS; j++) if (covered(s, j)) left.add(j);
      const { ctx, world } = frame(d.stuck, s, { wells: { reserve: s0.tab[i]!, reserveGlow: 0 } });
      const dpr = window.devicePixelRatio || 1;
      ctx.drawImage(band, 0, BAND.top * dpr, band.width, (BAND.bottom - BAND.top) * dpr, 0, BAND.top, 390, BAND.bottom - BAND.top);
      // The plaque's second chip: "Peak tops" is cut as a part, so the row says the stock against par instead.
      const px = band.getContext("2d")!.getImageData(Math.round(300 * dpr), Math.round(383 * dpr), 1, 1).data;
      ctx.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`;
      ctx.fillRect(14, 381, 362, 28);
      ctx.save();
      ctx.font = `700 15px ${CARD_FONT}`;
      ctx.fillStyle = "rgba(246,235,208,0.9)";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText("Stock cards (par)", 26, 395);
      ctx.textAlign = "right";
      ctx.font = `800 15px ${CARD_FONT}`;
      ctx.fillText(`${s.turns} (${s.stockPar})`, 364, 395);
      ctx.restore();
      world();
      drawFaintRanks(ctx, s, "all", left);
      pill(ctx, TP_WORLD_W / 2, WELL.y + WELL.h + 20, `THE ${RANK_LABELS[rankOf(s0.tab[i]!)]} IN RESERVE NEVER PLAYED ON THE ${RANK_LABELS[rankOf(s.top)]}`, { size: 13, bg: "rgba(7,7,10,0.84)", fg: "#f6ebd0", border: "rgba(255,107,107,0.8)" });
      ctx.restore();
      return { parked: i };
    }
    case "new-rival": {
      // Race / ghost / live: mid-play, and under the table the rival's mini-view: their three peaks as a silhouette
      // clearing, their run, their reserve card and their score (the new split) beside yours.
      const s0 = at(d.near, 600);
      const i = parkable(s0);
      const s = park(s0, i);
      const { ctx } = frame(d.near, s, { ...NORMAL, wells: { reserve: s0.tab[i]! } });
      // The ghost: the rival's own recorded run, at the moment they had cleared 9 (close behind you).
      const gt = ticksOf(d.flaw).find((t) => d.flaw.states[t]!.clearedCount >= 9) ?? 600;
      const g0 = at(d.flaw, gt);
      const gi = parkable(g0);
      const g = gi >= 0 ? park(g0, gi) : g0;
      drawRival(ctx, d.flaw, g, gi >= 0 ? g0.tab[gi]! : -1, score8(d.near, s).total);
      return;
    }
    case "lv-easy":
      frame(d.easy, at(d.easy, 700), { faint: "all", parRun: true, wells: { reserve: -1, peek: 3 }, level: "EASY · EVERY RANK + 3 STOCK CARDS" });
      return;
    case "lv-normal": {
      const s0 = at(d.near, 420);
      const i = parkable(s0);
      frame(d.near, park(s0, i), { ...NORMAL, wells: { reserve: s0.tab[i]! }, level: "NORMAL · EVERY RANK + RESERVE" });
      return;
    }
    case "lv-hard": {
      const s0 = at(d.hard, 900);
      const i = parkable(s0);
      frame(d.hard, park(s0, i), { faint: "one", parRun: true, wells: { reserve: s0.tab[i]! }, level: "HARD · NO WRAP · ONE LAYER DEEP" });
      return;
    }
    case "lv-expert":
      frame(d.expert, at(d.expert, 700), { faint: "one", parRun: true, wells: { reserve: -1, shut: true }, level: "EXPERT · ONE PARK PER STOCK CARD" });
      return;
    case "clip": {
      // 0–1.4 s: three cards into the run, faint ranks; 1.4–2.4 s: the card over a face-down card slides into the reserve
      // and its cover lifts; 2.4–3.2 s: the plan traces through the faint ranks and the reserve; 3.2–7.4 s: the rest plays
      // card by card, the parked card from the reserve at its turn; 7.4–8 s: the run holds.
      const t = k.t;
      const g = signature(d);
      const tParkA = 1.4;
      const tParkB = 2.4;
      const tPlan = 3.2;
      const playT = (n: number) => tPlan + (n * 4.2) / g.rest.length;
      let n = 0;
      while (n < g.rest.length && t >= playT(n + 1)) n++;
      const base = n === 0 ? g.s0 : at(d.flaw, g.rest[n - 1]!.tick);
      const parked = t >= tParkB;
      const inReserve = parked && !base.cleared[g.reserved];
      const shown = parked && !base.cleared[g.reserved] ? park(base, g.reserved) : t >= tParkA && n === 0 ? park(base, g.reserved) : base;
      let moving: { card: number; x: number; y: number } | null = null;
      if (t >= tParkA && t < tParkB) {
        const b = tpCardBox(g.reserved, TP_CARD_W);
        const e = Math.min(1, (t - tParkA) / (tParkB - tParkA));
        const q = 1 - (1 - e) ** 3;
        moving = { card: g.card, x: b.x + (WELL.reserve + 17 - b.x) * q, y: b.y + (WELL.y + 25 - b.y) * q };
      }
      const { ctx, world } = frame(d.flaw, shown, { ...NORMAL, wells: { reserve: inReserve ? g.card : -1, reserveGlow: inReserve && n < g.rest.length && g.rest[n]!.i === g.reserved ? 1 : 0, moving } });
      world();
      if (t >= tParkB) drawPlan(ctx, g.rest.slice(n), 0, n === 0 ? Math.min(1, (t - tParkB) / 0.8) : 1, g.reserved);
      if (n > 0) glow(ctx, DISCARD.x, DISCARD.y + 50, 120, "rgba(255,200,90,0.9)", 0.25 * Math.max(0, 1 - (t - playT(n)) * 3));
      if (n === g.rest.length) say(ctx, TP_WORLD_W / 2, TP_FLAME_Y + 30, `RUN ${g.run.length} · PAR RUN BEATEN`, { size: 20, color: "#ffe7a6" });
      else
        pill(ctx, TP_WORLD_W / 2, TP_FLAME_Y + 20, t < tParkA ? "READ THE RANKS" : t < tParkB ? `PARK THE ${RANK_LABELS[rankOf(g.card)]} · LIFT ITS COVER` : n === 0 ? "PLAN THE RUN" : `RUN ${3 + n} · ${g.rest.length - n} MORE IN SIGHT`, {
          size: 13,
          bg: "rgba(7,7,10,0.8)",
          fg: "#c8f3ff",
          border: "rgba(160,232,255,0.6)",
        });
      ctx.restore();
      return;
    }
  }
}

/** The rival's mini-view (CSS px), in the band under the table: name, the peaks' silhouette, run, reserve and score. */
function drawRival(ctx: CanvasRenderingContext2D, r: Run, s: TpState, reserve: number, mine: number): void {
  const x = 12;
  const y = WORLD_CSS_H - 92;
  const w = 366;
  const h = 98;
  ctx.save();
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = "rgba(9,12,24,0.86)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(160,232,255,0.45)";
  ctx.stroke();
  ctx.textBaseline = "middle";
  // Name and mode.
  ctx.textAlign = "left";
  ctx.font = `800 13px ${CARD_FONT}`;
  ctx.fillStyle = "#c8f3ff";
  ctx.fillText("RIVAL · GHOST", x + 14, y + 18);
  // The peaks: 28 tiny cards at their own layout, cleared ones gone, face-down ones dark, the open ones light.
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (let j = 0; j < TP_CARDS; j++) {
    const b = tpCardBox(j, TP_CARD_W);
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w);
    maxY = Math.max(maxY, b.y + b.h);
  }
  const sc = Math.min(110 / (maxX - minX), 54 / (maxY - minY));
  const ox = x + 14 - minX * sc;
  const oy = y + 32 - minY * sc;
  for (let j = 0; j < TP_CARDS; j++) {
    const b = tpCardBox(j, TP_CARD_W);
    const bx = ox + b.x * sc;
    const by = oy + b.y * sc;
    rr(ctx, bx, by, b.w * sc, b.h * sc, 2);
    if (s.cleared[j]) {
      ctx.strokeStyle = "rgba(246,235,208,0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = tpFree(s, j) ? "#f6ebd0" : "#3b4a8a";
    ctx.fill();
    ctx.strokeStyle = "rgba(9,12,24,0.9)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  // Run and reserve.
  const cx = x + 140;
  ctx.font = `700 11px ${CARD_FONT}`;
  ctx.fillStyle = "rgba(246,235,208,0.7)";
  ctx.fillText("RUN", cx, y + 46);
  ctx.font = `900 24px ${CARD_FONT}`;
  ctx.fillStyle = "#ffe7a6";
  ctx.fillText(String(s.run), cx, y + 70);
  ctx.font = `700 11px ${CARD_FONT}`;
  ctx.fillStyle = "rgba(246,235,208,0.7)";
  ctx.fillText(`best ${s.bestRun}`, cx, y + 88);
  const rx = x + 196;
  ctx.font = `700 11px ${CARD_FONT}`;
  ctx.fillStyle = "#7fe3ff";
  ctx.fillText("RESERVE", rx, y + 46);
  rr(ctx, rx, y + 56, 34, 34, 6);
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = "rgba(127,227,255,0.8)";
  ctx.stroke();
  ctx.setLineDash([]);
  if (reserve >= 0) {
    rr(ctx, rx + 3, y + 59, 28, 28, 4);
    ctx.fillStyle = "#f6ebd0";
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = `900 15px ${CARD_FONT}`;
    ctx.fillStyle = isRed(reserve) ? "#c8202f" : "#141414";
    ctx.fillText(RANK_LABELS[rankOf(reserve)]!, rx + 17, y + 73);
  }
  // Scores: theirs (the new split, live) and the gap to yours.
  const sp = score8(r, s);
  ctx.textAlign = "right";
  ctx.font = `700 11px ${CARD_FONT}`;
  ctx.fillStyle = "rgba(246,235,208,0.7)";
  ctx.fillText(`CLEARED ${s.clearedCount}/28 · STOCK ${s.turns}`, x + w - 14, y + 18);
  ctx.font = `900 30px ${CARD_FONT}`;
  ctx.fillStyle = "#f6ebd0";
  ctx.fillText(String(sp.total), x + w - 14, y + 56);
  const gap = mine - sp.total;
  ctx.font = `800 13px ${CARD_FONT}`;
  ctx.fillStyle = gap >= 0 ? "#8ff0a4" : "#ff8a8a";
  ctx.fillText(gap >= 0 ? `YOU +${gap}` : `YOU ${gap}`, x + w - 14, y + 84);
  ctx.restore();
}
