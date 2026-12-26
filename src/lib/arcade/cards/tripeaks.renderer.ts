/**
 * TriPeaks' art and layout (display only; the sim is tripeaks.ts). The world is 414 × 772: HUD chips across the top,
 * three tall peaks of large cards, the run readout ("Run 3 (best 5)"; a row of ten flames until 3 Nov 2026), and the stock and discard on a dark panel
 * at the bottom, within thumb reach. Playable cards glow gold. tpHit reads the same layout.
 * The Cards & Board overhaul (15 Nov 2026, display only): real cards (realArt.renderer.ts), 54 × 80, the bottom row's
 * ten overlapping a little (each card's index shows), the peaks' rows overlapping like a real deal, and the stock and
 * discard as a large pair just under them; on the live stage a played card slides to the discard, the card it uncovers
 * flips, and a turned stock card slides off and flips (CardMotion).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { finishPlaqueAge } from "../finishPlaque.renderer";
import { reducedMotion } from "../art.renderer";
import { tableFinish, tableStats, tableSlot } from "./table.renderer";
import { cardLabel } from "./cards";
import { CARD_FONT } from "./cards.renderer";
import { CardLayer, CardMotion, drawRealCard, drawTableFelt } from "./realArt.renderer";
import { arcPoint, drawSparks, FxTimeline } from "./cardsFx.renderer";
import { roundRect } from "./cards.renderer";
import { summitCanPark, summitPark, summitParkPlays, TP_CARDS, TP_INPUT_HINT, TP_INPUT_PARK, TP_INPUT_TAP, TP_INPUT_UNDO, TP_LV_EASY, TP_PARK_PILE, TP_REV_PARK, TP_STOCK, TP_STOCK_PILE, tpFree, tpGlows, tpHintButtonOn, tpHintsLeft, tpPack, tpPlayable, tpUndosLeft, tripeaksGameAt, type TpState } from "./tripeaks";
import { drawTripeaksSigned, type SummitTable } from "./tripeaksSigned.renderer";
import { tpHintMove } from "./tripeaksSolver";
import { drawCardButton, inButton, type CardButtonBox } from "./cardButtons.renderer";

export const TP_WORLD_W = 414;
export const TP_WORLD_H = 772;
export const TP_BG = "#0E2A57";

/** Fan all four rows between the wood rail and the run line. */
export const TP_CARD_W = 98;
export const TP_CARD_H = 144;
const MARGIN = 7;
const ROW_Y0 = 47;
export const TP_FLAME_Y = 417;
const PEAK_BOTTOM = TP_FLAME_Y - 19;
const PEAK_HEIGHT = PEAK_BOTTOM - ROW_Y0;
export const TP_PANEL_Y = TP_FLAME_Y + 30;
export const TP_PILE_W = 115;
export const TP_PILE_H = 170;
const BTN_Y = TP_WORLD_H - 73;
// Leave the rail, the discard well's 20-unit drop padding and two units of clearance.
export const TP_PILE_Y = BTN_Y - 8 - 20 - 2 - TP_PILE_H;
export const TP_STOCK_X = TP_WORLD_W / 2 - 20 - TP_PILE_W;
export const TP_DISCARD_X = TP_WORLD_W / 2 + 20;

/** A peak card's box. */
export function tpCardBox(i: number, w = TP_CARD_W) {
  let row: number;
  let u: number;
  if (i < 3) {
    row = 0;
    u = 3 * i + 1.5;
  } else if (i < 9) {
    const j = i - 3;
    row = 1;
    u = 3 * (j >> 1) + 1 + (j & 1);
  } else if (i < 18) {
    row = 2;
    u = i - 9 + 0.5;
  } else {
    row = 3;
    u = i - 18;
  }
  const h = Math.round(w * 1.47);
  const pitch = (TP_WORLD_W - 2 * MARGIN - w) / 9;
  return { x: MARGIN + u * pitch, y: ROW_Y0 + row * (PEAK_HEIGHT - h) / 3, w, h, row };
}

/** tripeaksRev 8's parked card, in the margin beside the stock (its art, and a hit area of 44 px on a 375 px phone). */
export const TP_PARK_BOX = { x: 4, y: TP_PILE_Y + 48, w: 50, h: 74 } as const;
/** The park's button, under the pair. */
export const TP_PARK_BUTTON: CardButtonBox = { x: TP_WORLD_W / 2 - 105, y: BTN_Y, w: 210, h: 46 };
const overPark = (x: number, y: number) => x <= TP_PARK_BOX.x + TP_PARK_BOX.w + 4 && y >= TP_PARK_BOX.y - 14 && y <= TP_PARK_BOX.y + TP_PARK_BOX.h + 14;
/** Whether a card of the peaks (or the parked card) can be picked up. */
export function tpHolds(state: TpState, hit: number): boolean {
  return hit === TP_PARK_PILE ? (state.parked ?? -1) >= 0 : hit >= 0 && hit < TP_CARDS && tpFree(state, hit);
}
const tpHeldBox = (i: number, width?: number) => (i === TP_PARK_PILE ? TP_PARK_BOX : tpCardBox(i, width));

/** What a tap at a point hits: a peak card's index, TP_STOCK_PILE, or -1 (covered cards are under the ones drawn over them). */
export function tpHit(state: TpState, x: number, y: number, width = TP_CARD_W): number {
  if (summitPark(state) && (state.parked ?? -1) >= 0 && overPark(x, y)) return TP_PARK_PILE;
  for (let i = TP_CARDS - 1; i >= 0; i--) {
    if (state.cleared[i]) continue;
    const b = tpCardBox(i, width);
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i;
  }
  if (x >= TP_STOCK_X - 14 && x <= TP_STOCK_X + TP_PILE_W + 14 && y >= TP_PILE_Y - 14 && y <= TP_PILE_Y + TP_PILE_H + 14) return TP_STOCK_PILE;
  return -1;
}

/** Whether a point is over the discard (a drag's drop). */
export function tpOverDiscard(x: number, y: number): boolean {
  return x >= TP_DISCARD_X - 20 && x <= TP_DISCARD_X + TP_PILE_W + 20 && y >= TP_PILE_Y - 30 && y <= TP_PILE_Y + TP_PILE_H + 20;
}

export interface TpView {
  start?: { x: number; y: number; hit: number; moved: boolean } | null;
  peakWidth?: number;
  pressed: number;
  drag: { index: number; x: number; y: number; ox: number; oy: number } | null;
  /** The live stage's card motion; none on reveals and replays. */
  motion?: CardMotion;
  /** The discard as last drawn (its top, and the card under it while a new top slides in). */
  discard?: { top: number; under: number; trail?: number[] };
  previousRun?: number;
  /** Stage 2's effects (the overhaul): the timeline, the card the phone last tried and the state seen last frame. */
  fx?: FxTimeline;
  lastTry?: number;
  /** The difficulty levels: the level button held (its input kind), 0 for none. */
  button?: number;
  /** tripeaksRev 8: the next exposed card tapped is parked. */
  parking?: boolean;
  /** tripeaksRev 8's signed table as last drawn, when things on it changed, and whether a frame has been drawn. */
  table?: SummitTable;
  marks?: Map<string, { value: number; at: number }>;
  drawn?: boolean;
  seen?: { run: number; turns: number; peaks: number; rejects: number; ended: number; tick: number; top: number };
}

export function tpNewView(): TpView {
  return { pressed: -1, drag: null, motion: new CardMotion(), discard: { top: -1, under: -1 }, fx: new FxTimeline(), lastTry: -1 };
}

export function tpCancelPointer(view: TpView): void {
  view.start = null;
  view.pressed = -1;
  view.drag = null;
  view.button = 0;
}

/** tripeaksRev 8's button pressed: start or stop parking, or play the parked card (its input), else null. */
export function tpParkPress(state: TpState, view: TpView): { k: number; a: number; b: number; c: number } | null {
  if (!summitPark(state) || state.ended !== 0) return null;
  if (!state.parkUsed) view.parking = !view.parking;
  else if (summitParkPlays(state)) return { k: TP_INPUT_TAP, a: TP_PARK_PILE, b: 0, c: 0 };
  return null;
}

/** Resolve a table gesture against the last painted layout. */
export function tpCardPointer(state: TpState, view: TpView, kind: "down" | "move" | "up", x: number, y: number) {
  if (kind === "down") {
    const hit = tpHit(state, x, y, view.peakWidth);
    // A covered back consumes the hit. Never select it or search through it.
    if (hit !== TP_STOCK_PILE && !tpHolds(state, hit)) {
      tpCancelPointer(view);
      return null;
    }
    view.start = { x, y, hit, moved: false };
    view.pressed = hit;
    return null;
  }
  const s = view.start;
  if (!s) return null;
  // A queued action (e.g. Undo) can cover the card between pointer events.
  if (s.hit !== TP_STOCK_PILE && !tpHolds(state, s.hit)) {
    tpCancelPointer(view);
    return null;
  }
  if (kind === "move") {
    if (!s.moved && s.hit !== TP_STOCK_PILE && Math.hypot(x - s.x, y - s.y) > 10) {
      s.moved = true;
      const b = tpHeldBox(s.hit, view.peakWidth);
      view.drag = { index: s.hit, x, y, ox: s.x - b.x, oy: s.y - b.y };
    }
    if (view.drag) {
      view.drag.x = x;
      view.drag.y = y;
    }
    return null;
  }
  view.start = null;
  view.pressed = -1;
  view.drag = null;
  // The card tried (stage 2: a refused one leans to the discard and back; display only).
  view.lastTry = s.hit;
  // tripeaksRev 8: a card tapped while parking, or dropped on the park, is parked.
  if (summitPark(state) && summitCanPark(state, s.hit) && (s.moved ? overPark(x, y) : view.parking)) {
    view.parking = false;
    return { k: TP_INPUT_PARK, a: s.hit, b: 0, c: 0 };
  }
  // A tap plays (or turns the stock); a drag plays only when dropped on the discard.
  if (!s.moved || tpOverDiscard(x, y)) return { k: TP_INPUT_TAP, a: s.hit, b: 0, c: 0 };
  return null;
}



const discardAt = () => ({ x: TP_DISCARD_X + TP_PILE_W / 2, y: TP_PILE_Y + TP_PILE_H / 2 });

/** The shared success layer: runs of five and more, each peak top, and the clear. */
export const TRIPEAKS_FX: ArcadeFxSpec<TpState> = {
  game: "tripeaks",
  world: "cards",
  width: TP_WORLD_W,
  height: TP_WORLD_H,
  shake: false,
  events: [
    { kind: "combo", count: (s) => s.plays, when: (s) => s.run >= 5, at: discardAt, label: (s) => `RUN ${s.run}` },
    {
      kind: "perfect",
      count: (s) => s.peaks,
      at: (s) => (s.lastPlay >= 0 && s.lastPlay < 3 ? { x: tpCardBox(s.lastPlay).x + TP_CARD_W / 2, y: tpCardBox(s.lastPlay).y + TP_CARD_H / 2 } : null),
      label: () => "PEAK!",
    },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "CLEARED!" },
  ],
  misses: [{ count: (s) => s.rejects }],
};

export function drawTripeaks(ctx: CanvasRenderingContext2D, state: TpState, size: CanvasSize, view?: TpView): void {
  // tripeaksRev 8 is drawn to the signed look (24 Dec 2026); every older stamp keeps the table below.
  if (summitPark(state)) {
    drawTripeaksSigned(ctx, state, size, view);
    if (view) view.drawn = true;
    return;
  }
  arcadeFx(ctx, TRIPEAKS_FX, state, () => drawTripeaksWorld(ctx, state, size, view), size);
  // The live stage's view alone: reveals, replays and stills draw the table without the plaque (stage 12 F6).
  if (view && tripeaksShowsFinish(state)) drawTripeaksFinish(ctx, state, size);
}

/** Stage 12 F6 (5 Dec 2026): a run the buzzer or the stock ends ends on the family plaque (a clear keeps CLEARED!). */
export const tripeaksShowsFinish = (state: TpState): boolean => state.ended === 2 || state.ended === 3;

/** The plaque: peak cards cleared counting up out of 28, the longest run and peak tops under it (display only). */
function drawTripeaksFinish(ctx: CanvasRenderingContext2D, state: TpState, size: CanvasSize): void {
  tableFinish(
    ctx,
    size.width,
    size.height,
    finishPlaqueAge(ctx, state.finishTick || state.tick, "tripeaks"),
    {
      count: { value: state.clearedCount, after: ` / ${TP_CARDS}` },
      line: "CARDS CLEARED",
      chips: [
        { label: "Longest run", value: state.bestRun },
        { label: "Peak tops", value: state.peaks, suffix: " / 3" },
      ],
    },
    reducedMotion(),
  );
}

function drawTripeaksWorld(ctx: CanvasRenderingContext2D, state: TpState, size: CanvasSize, view?: TpView): void {
  const W = TP_WORLD_W;
  ctx.save();
  ctx.scale(size.width / W, size.height / TP_WORLD_H);
  drawTableFelt(ctx, W, TP_WORLD_H, state.lv || summitPark(state) ? BTN_Y - 8 : TP_WORLD_H - 7);
  const cards = new CardLayer(ctx, view?.motion ?? null);
  noticeTripeaks(state, view);
  const nudge = view?.fx?.at<number>("nudge") ?? null;

  const park = summitPark(state);
  const left = (park ? state.stock.length : TP_STOCK) - state.stockPos;
  tableStats(ctx, W, park ? [["CLEARED", `${state.clearedCount}/${TP_CARDS}`], ["DRAWN", String(state.turns)], ["STOCK PAR", String(state.stockPar)]] : [["CLEARED", `${state.clearedCount}/${TP_CARDS}`], ["STOCK", String(left)],
    state.stockPar === undefined ? ["PEAKS", `${state.peaks}/3`] : ["PAR", String(state.stockPar)]]);

  // Show the full stock tap and discard drop regions, including their existing padding.
  tableSlot(ctx, TP_STOCK_X - 14, TP_PILE_Y - 14, TP_PILE_W + 28, TP_PILE_H + 28);
  tableSlot(ctx, TP_DISCARD_X - 20, TP_PILE_Y - 30, TP_PILE_W + 40, TP_PILE_H + 50);
  const canvasWidth = ctx.canvas?.clientWidth || W;
  const width = TP_CARD_W + Math.max(0, Math.min(7, (390 - canvasWidth) / 10));
  if (view) view.peakWidth = width;
  const edge = 1.5;
  const pileW = TP_PILE_W + edge * 2;
  const pileH = TP_PILE_H + edge * 2;
  const pileY = TP_PILE_Y - edge;
  const stockX = TP_STOCK_X - edge;
  const discardX = TP_DISCARD_X - edge;

  // Labels over the pair.
  ctx.fillStyle = "rgba(246,235,208,0.75)";
  ctx.font = `700 14px ${CARD_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(park && left > 0 ? `NEXT · ${left} left` : `STOCK ${left}`, TP_STOCK_X + TP_PILE_W / 2, TP_PILE_Y - 23);
  ctx.fillText("DISCARD", TP_DISCARD_X + TP_PILE_W / 2, TP_PILE_Y - 14);

  // The stock: up to three backs; the next card is noted at the stock so a turn slides it from there.
  if (park && left > 0) {
    // tripeaksRev 8: the next stock card can be read, dimmed; the rest are backs under it.
    const next = state.stock[state.stockPos]!;
    for (let k = Math.min(3, left) - 1; k >= 1; k--) cards.card(-100 - k, -1, stockX + k * 2, pileY - k * 2, pileW, pileH, { down: true });
    const held = view?.pressed === TP_STOCK_PILE;
    cards.card(next, next, stockX, pileY, pileW, pileH, { dim: state.ended === 0 ? TP_NEXT_DIM : 0.58, glow: held ? 1 : 0, lift: held ? 0.6 : 0 });
  } else if (left > 0) {
    for (let k = Math.min(3, left) - 1; k >= 0; k--) cards.card(-100 - k, -1, stockX + k * 2, pileY - k * 2, pileW, pileH, { down: true, glow: k === 0 && view?.pressed === TP_STOCK_PILE ? 1 : 0, lift: k === 0 && view?.pressed === TP_STOCK_PILE ? 0.6 : 0 });
    view?.motion?.seed(state.stock[state.stockPos]!, stockX, pileY, true);
  } else tableSlot(ctx, stockX, pileY, pileW, pileH, -1, "EMPTY");

  // The discard: the card under the top stays drawn while the new top slides in.
  const d = view?.discard;
  // Only fan cards actually seen during this run. Undo or a new stock card clears the trail.
  if (d && d.top !== state.top) {
    d.trail = state.run > (view?.previousRun ?? 0) && d.top >= 0 ? [...(d.trail ?? []).slice(-3), d.top] : [];
    if (view) view.previousRun = state.run;
  }
  if (d && state.ended === 0) {
    d.trail?.forEach((card, i) => {
      ctx.save();
      ctx.translate(TP_DISCARD_X + TP_PILE_W - 3 + i * 8, TP_PILE_Y + 12 + i * 5);
      ctx.rotate(0.07 + i * 0.05);
      drawRealCard(ctx, card, 0, 0, 46, 68, { dim: 0.58 });
      ctx.restore();
    });
  }
  if (d && d.top !== state.top) {
    d.under = d.top;
    d.top = state.top;
  }
  if (d && d.under >= 0 && d.under !== state.top) cards.card(d.under, d.under, discardX, pileY, pileW, pileH);
  const fresh = state.lastTick > 0 ? Math.max(0, 1 - (state.tick - state.lastTick) / 16) : 0;

  const drag = view?.drag && tpHolds(state, view.drag.index) ? view.drag : null;
  const hint = tpHintShown(state, view);
  if (hint && hint.move === TP_STOCK_PILE) drawHintRing(ctx, TP_STOCK_X - 4, TP_PILE_Y - 10, TP_PILE_W + 14, TP_PILE_H + 14, hint.glow);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 38, W, BTN_Y - 8 - 38);
  ctx.clip();
  for (let i = 0; i < TP_CARDS; i++) {
    if (state.ended === 1) {
      const b = tpCardBox(i, width);
      const peak = Math.min(2, Math.floor((b.x + b.w / 2) * 3 / W));
      const light = view?.fx?.at(`light${peak}`);
      const waiting = peak > 0 && !light && view?.fx?.at("light0");
      const lit = !waiting && (!light || light.k >= (3 - b.row) / 4);
      drawRealCard(ctx, state.tab[i]!, b.x, b.y, b.w, b.h, lit ? { glow: 1 } : { dim: 0.58 });
      continue;
    }
    if (state.cleared[i] || (drag && drag.index === i)) continue;
    const b = tpCardBox(i, width);
    const free = tpFree(state, i);
    const playable = state.ended === 0 && tpPlayable(state, i) && tpGlows(state);
    const up = free && view?.pressed === i;
    // A refused card leans towards the discard and springs back.
    let nx = 0;
    let ny = 0;
    if (nudge && nudge.data === i) {
      const dx = TP_DISCARD_X - b.x;
      const dy = TP_PILE_Y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const push = Math.sin(Math.PI * nudge.k) * 12;
      nx = (dx / d) * push;
      ny = (dy / d) * push;
    }
    const parkable = park && view?.parking && summitCanPark(state, i);
    cards.card(state.tab[i]!, state.tab[i]!, b.x + nx, b.y + ny, b.w, b.h, {
      // tripeaksRev 8: a covered card lies face up, dimmed, so its rank can be read.
      down: !free && !park,
      dim: tripeaksShowsFinish(state) ? 0.58 : free ? 0 : park ? TP_COVERED_DIM : 0,
      glow: up || parkable ? 1 : Math.max(playable ? 0.7 : 0, hint && hint.move === i ? hint.glow : 0),
      lift: up ? 1 : 0,
    }, nx !== 0 || ny !== 0);
  }
  if (park) drawPark(ctx, cards, state, view, drag?.index === TP_PARK_PILE);
  cards.card(state.top, state.top, discardX, pileY, pileW, pileH, { glow: fresh * 0.9 });
  cards.flush();
  if (view?.fx) drawTripeaksFx(ctx, state, view.fx, width);

  ctx.save();
  ctx.fillStyle = "#ffe7a6";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `900 14px ${CARD_FONT}`;
  ctx.fillText("RUN", TP_STOCK_X, TP_FLAME_Y);
  ctx.font = `900 ${22 + Math.min(10, state.run)}px ${CARD_FONT}`;
  ctx.shadowColor = "#ffc85a";
  ctx.shadowBlur = Math.min(12, state.run);
  ctx.fillText(String(state.run), TP_STOCK_X + 40, TP_FLAME_Y);
  ctx.shadowBlur = 0;
  ctx.font = `700 14px ${CARD_FONT}`;
  ctx.fillStyle = "rgba(225,255,230,0.8)";
  ctx.fillText(`best ${state.bestRun}`, TP_STOCK_X + 88, TP_FLAME_Y);
  ctx.restore();

  // A run that ended stuck (stock gone, nothing playable) says why above the wells.
  const stuck = tpStuckLines(state);
  if (stuck) {
    ctx.font = `800 15px ${CARD_FONT}`;
    ctx.fillStyle = "rgba(246,235,208,0.95)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${stuck[0]} ${stuck[1]}`, W / 2, TP_PILE_Y - 49);
  }

  if (drag) {
    const b = tpHeldBox(drag.index, width);
    const card = state.tab[drag.index === TP_PARK_PILE ? state.parked! : drag.index]!;
    const lifted = new CardLayer(ctx, view?.motion ?? null);
    lifted.card(card, card, drag.x - drag.ox, drag.y - drag.oy - 4, b.w, b.h, { glow: 1, lift: 1 }, true);
  }
  ctx.restore();
  if (state.lv) drawLevelButtons(ctx, state, view);
  if (park) drawParkButton(ctx, state, view);
  ctx.restore();
}

/** tripeaksRev 8: how far a covered peak card and the next stock card are dimmed; their ranks stay readable. */
const TP_COVERED_DIM = 0.42;
const TP_NEXT_DIM = 0.3;

/** tripeaksRev 8's park: the parked card, or its empty place. */
function drawPark(ctx: CanvasRenderingContext2D, cards: CardLayer, state: TpState, view: TpView | undefined, dragged: boolean): void {
  const b = TP_PARK_BOX;
  ctx.fillStyle = "rgba(246,235,208,0.75)";
  ctx.font = `700 13px ${CARD_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PARK", b.x + b.w / 2, b.y - 11);
  tableSlot(ctx, b.x, b.y, b.w, b.h);
  if ((state.parked ?? -1) < 0 || dragged) return;
  const card = state.tab[state.parked!]!;
  const held = view?.pressed === TP_PARK_PILE;
  const glow = held ? 1 : state.ended === 0 && summitParkPlays(state) && tpGlows(state) ? 0.7 : 0;
  cards.card(card, card, b.x, b.y, b.w, b.h, { dim: tripeaksShowsFinish(state) ? 0.58 : 0, glow, lift: held ? 1 : 0 });
}

/** The words on the park's button. */
export function tpParkText(state: TpState, parking = false): string {
  if (!state.parkUsed) return parking ? "Tap a card to park" : "Park a card (1 left)";
  return (state.parked ?? -1) >= 0 ? `Play parked ${cardLabel(state.tab[state.parked!]!)}` : "Park used";
}

function drawParkButton(ctx: CanvasRenderingContext2D, state: TpState, view?: TpView): void {
  const live = state.ended === 0 && (!state.parkUsed || summitParkPlays(state));
  drawCardButton(ctx, TP_PARK_BUTTON, "none", tpParkText(state, view?.parking), { wood: true, live, held: view?.button === TP_INPUT_PARK || Boolean(view?.parking) });
}

/** Starts stage 2's effects from what changed since the last frame (display only; the live stage's view alone). */
export function noticeTripeaks(state: TpState, view?: TpView): void {
  const fx = view?.fx;
  if (!view || !fx) return;
  const seen = view.seen;
  view.seen = { run: state.run, turns: state.turns, peaks: state.peaks, rejects: state.rejects, ended: state.ended, tick: state.tick, top: state.top };
  if (!seen || state.tick < seen.tick) return;
  if (state.run > seen.run) fx.start("rung", 260, state.run);
  // A stock turn breaks a run of two or more: the ladder crumbles.
  if (state.turns > seen.turns && seen.run >= 2) fx.start("crumble", 520, Math.min(10, seen.run));
  // A peak's top card: it flies up from its peak with a sparkle (the card itself still lands on the discard).
  if (state.peaks > seen.peaks && state.lastPlay >= 0 && state.lastPlay < 3) fx.start("peak", 700, { index: state.lastPlay, card: state.top });
  if (state.parkUsed || state.ended) view.parking = false;
  if (state.rejects > seen.rejects && (view.lastTry ?? -1) >= 0 && (view.lastTry ?? -1) < TP_CARDS) fx.start("nudge", 300, view.lastTry);
  if (state.ended === 1 && seen.ended !== 1) for (let p = 0; p < 3; p++) fx.start(`light${p}`, 800, p, p * 260);
}

/** The same run gain and break cues, beside the slim count. */
function drawTripeaksFx(ctx: CanvasRenderingContext2D, state: TpState, fx: FxTimeline, width: number): void {
  const gain = fx.at("rung");
  const broken = fx.at<number>("crumble");
  const cue = gain ?? broken;
  if (cue && !state.ended) {
    ctx.save();
    ctx.globalAlpha = 1 - cue.k;
    ctx.fillStyle = gain ? "#ffe7a6" : "#ffb4bf";
    ctx.font = `900 16px ${CARD_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(gain ? "+1" : "Run over", TP_STOCK_X + 153, TP_FLAME_Y + (gain ? -12 : 12) * cue.k);
    ctx.restore();
  }
  const peak = fx.at<{ index: number; card: number }>("peak");
  if (peak) {
    const b = tpCardBox(peak.data.index, width);
    const p = arcPoint(b.x, b.y, b.x, b.y - 70, peak.k, 0);
    ctx.save();
    ctx.globalAlpha = 1 - peak.k;
    drawRealCard(ctx, peak.data.card, p.x, p.y, b.w, b.h, { glow: 1 });
    ctx.restore();
    drawSparks(ctx, b.x + b.w / 2, b.y + b.h / 2, peak.k, 46, 12);
  }
  for (let p = 0; p < 3; p++) {
    const light = fx.at(`light${p}`);
    if (!light) continue;
    const top = tpCardBox(p, width);
    drawSparks(ctx, top.x + top.w / 2, top.y + 6, light.k, 30, 8);
  }
}

/** The note for a run that ended stuck (`ended` 3: the stock is gone and no card plays), or null. Display only. */
export function tpStuckLines(state: Pick<TpState, "ended">): readonly [string, string] | null {
  return state.ended === 3 ? ["NO PLAYS", "LEFT"] : null;
}

/** The art game for a stage: the revision's sim with this draw (no stamp: tripeaksRev 1). */
export function tripeaksArtGame(view?: TpView, rev?: number | null, level?: string | null): ArcadeGame<TpState, ArcadeInputEvent | null> {
  return { ...tripeaksGameAt(rev, level), draw: (ctx, state, size) => drawTripeaks(ctx, state, size, view) };
}

/* ---- The difficulty levels: Undo (Easy) and Hint under the pair, the hint's glow (display only) ---- */

/** The level buttons: Undo (Easy only) and Hint. */
export function tpLevelButtons(state: Pick<TpState, "lv"> & { rev?: number }): readonly { kind: number; box: CardButtonBox }[] {
  // D6 (23 Nov 2026): tripeaksRev 4's Hard and Expert have no hints, so no level buttons.
  if (!state.lv || !tpHintButtonOn(state)) return [];
  return state.lv === TP_LV_EASY
    ? [
        { kind: TP_INPUT_UNDO, box: { x: 24, y: BTN_Y, w: 150, h: 46 } },
        { kind: TP_INPUT_HINT, box: { x: TP_WORLD_W - 24 - 150, y: BTN_Y, w: 150, h: 46 } },
      ]
    : [{ kind: TP_INPUT_HINT, box: { x: TP_WORLD_W / 2 - 75, y: BTN_Y, w: 150, h: 46 } }];
}
/** The level button under a point (its input kind), 0 for none. */
export function tpButtonHit(state: Pick<TpState, "lv"> & { rev?: number }, x: number, y: number): number {
  if (state.rev === TP_REV_PARK) return inButton(TP_PARK_BUTTON, x, y) ? TP_INPUT_PARK : 0;
  for (const b of tpLevelButtons(state)) if (inButton(b.box, x, y)) return b.kind;
  return 0;
}

function drawLevelButtons(ctx: CanvasRenderingContext2D, state: TpState, view?: TpView): void {
  for (const b of tpLevelButtons(state)) {
    if (b.kind === TP_INPUT_UNDO) {
      const left = tpUndosLeft(state);
      drawCardButton(ctx, b.box, "undo", `Undo (${left})`, { wood: true, live: state.ended === 0 && left > 0 && (state.hist?.length ?? 0) > 0, held: view?.button === b.kind });
    } else {
      const left = tpHintsLeft(state);
      drawCardButton(ctx, b.box, "hint", left === Infinity ? "Hint" : left > 0 ? `Hint (${left})` : "No hints", { wood: true, live: state.ended === 0 && left > 0, held: view?.button === b.kind });
    }
  }
}

const HINT_TICKS = 150;
const IDLE_HINT_TICKS = 8 * 60;
let hintMemo: { key: string; move: number } | null = null;

/** The hint showing now (live stage only): after a hint for 2.5 s, or on Easy after 8 s with no play. */
export function tpHintShown(state: TpState, view?: TpView): { move: number; glow: number } | null {
  if (!view || !state.lv || state.ended !== 0) return null;
  const asked = (state.hints ?? 0) > 0 ? state.tick - (state.hintTick ?? 0) : Infinity;
  const idle = state.lv === TP_LV_EASY && state.tick - Math.max(state.lastTick, state.hintTick ?? 0) >= IDLE_HINT_TICKS;
  if (!(asked < HINT_TICKS) && !idle) return null;
  const key = `${state.lv}:${state.noWrap ?? 0}:${tpPack(state).join(",")}`;
  if (hintMemo?.key !== key) hintMemo = { key, move: tpHintMove(state) };
  if (hintMemo.move < 0) return null;
  const pulse = 0.55 + 0.35 * Math.sin((state.tick / 60) * Math.PI * 1.4);
  return { move: hintMemo.move, glow: asked < HINT_TICKS ? Math.min(1, (HINT_TICKS - asked) / 30) * pulse : pulse };
}

function drawHintRing(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, glow: number): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, 9);
  ctx.strokeStyle = `rgba(242,199,92,${(0.95 * glow).toFixed(3)})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.restore();
}

export const tripeaksArt = tripeaksArtGame();
