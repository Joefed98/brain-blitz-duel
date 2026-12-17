/**
 * Rummy Rush's art and layout (Dec 2026, rummyRev 1; display only, the sim is rummy.ts). The world is 414 × 772 on the
 * Cards & Board blue felt, drawn with the shared deck (cards.renderer.ts): HUD chips across the top, the stock and the
 * discard pile side by side, a one-line prompt, then the hand in a fanned row within thumb reach. On Easy and Normal
 * the hand is laid out by its melds (each set or run together, underlined in gold, the leftovers after them); on Hard
 * and Expert in plain suit order. `rummyHit` reads the same layout, so what is tapped is what is drawn.
 *
 * Not yet hooked to the shared success layer (arcadeFx) or sounds: the second half adds them with the registration.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "../engine";
import { CARD_FONT, drawCard, drawChip, drawFelt, drawSlot, roundRect } from "./cards.renderer";
import { rankOf, suitOf } from "./cards";
import {
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_OUT,
  RUMMY_STOCK_OUT,
  rummyArrange,
  rummyCanDiscard,
  rummyCanDraw,
  rummyGameAt,
  rummyMeldedForScore,
  rummyStateLevel,
  type RummyState,
} from "./rummy";

export const RUMMY_WORLD_W = 414;
export const RUMMY_WORLD_H = 772;
export const RUMMY_BG = "#0E2A57";

export const RUMMY_PILE_W = 96;
export const RUMMY_PILE_H = 138;
export const RUMMY_PILE_Y = 112;
export const RUMMY_STOCK_X = 64;
export const RUMMY_DISCARD_X = RUMMY_WORLD_W - 64 - RUMMY_PILE_W;
export const RUMMY_CARD_W = 70;
export const RUMMY_CARD_H = 102;
/** The hand's row: lifted cards (the one just drawn) sit 14 px higher. */
export const RUMMY_HAND_Y = 600;
const HAND_STEP = 42;
const GROUP_GAP = 10;
const PROMPT_Y = 360;

export interface RummyCardSpot {
  card: number;
  x: number;
  y: number;
  /** The meld it sits in (an index into the arrangement's melds), or -1. */
  meld: number;
}

/** Where each hand card is drawn, left to right (later cards drawn over earlier ones). */
export function rummyHandLayout(state: Pick<RummyState, "hand" | "drawn" | "lv">): RummyCardSpot[] {
  const show = rummyStateLevel(state).showMelds;
  const order: { card: number; meld: number }[] = [];
  if (show) {
    const a = rummyArrange(state.hand);
    a.melds.forEach((m, i) => {
      const cards = m.every((c) => rankOf(c) === rankOf(m[0]!)) ? [...m].sort((x, y) => suitOf(x) - suitOf(y)) : [...m].sort((x, y) => rankOf(x) - rankOf(y));
      for (const c of cards) order.push({ card: c, meld: i });
    });
    for (const c of a.leftover) order.push({ card: c, meld: -1 });
  } else {
    for (const c of [...state.hand].sort((x, y) => suitOf(x) - suitOf(y) || rankOf(x) - rankOf(y))) order.push({ card: c, meld: -1 });
  }
  // Gaps between groups (melds, then the leftovers).
  let gaps = 0;
  for (let i = 1; i < order.length; i++) if (order[i]!.meld !== order[i - 1]!.meld) gaps++;
  const width = (order.length - 1) * HAND_STEP + RUMMY_CARD_W + gaps * GROUP_GAP;
  let x = (RUMMY_WORLD_W - width) / 2;
  const out: RummyCardSpot[] = [];
  order.forEach((o, i) => {
    if (i > 0) x += HAND_STEP + (o.meld !== order[i - 1]!.meld ? GROUP_GAP : 0);
    out.push({ card: o.card, x, y: RUMMY_HAND_Y - (o.card === state.drawn ? 14 : 0), meld: o.meld });
  });
  return out;
}

export type RummyHit = { kind: "stock" } | { kind: "discard" } | { kind: "card"; card: number } | null;

/** What a tap at world (x, y) lands on: a hand card (its visible part), the stock, the discard pile, or nothing. */
export function rummyHit(state: RummyState, x: number, y: number): RummyHit {
  const spots = rummyHandLayout(state);
  for (let i = spots.length - 1; i >= 0; i--) {
    const s = spots[i]!;
    const next = spots[i + 1];
    const right = next ? Math.min(s.x + RUMMY_CARD_W, next.x) : s.x + RUMMY_CARD_W;
    if (x >= s.x - 2 && x <= right + (next ? 0 : 2) && y >= s.y - 4 && y <= s.y + RUMMY_CARD_H + 18) return { kind: "card", card: s.card };
  }
  const slop = 16;
  const inPile = (px: number) => x >= px - slop && x <= px + RUMMY_PILE_W + slop && y >= RUMMY_PILE_Y - slop && y <= RUMMY_PILE_Y + RUMMY_PILE_H + slop;
  if (inPile(RUMMY_STOCK_X)) return { kind: "stock" };
  if (inPile(RUMMY_DISCARD_X)) return { kind: "discard" };
  return null;
}

export interface RummyView {
  /** A hand card or pile held under the finger (display only). */
  pressed: RummyHit;
}

export function rummyNewView(): RummyView {
  return { pressed: null };
}

function samePress(a: RummyHit, b: RummyHit): boolean {
  if (!a || !b) return false;
  if (a.kind === "card" && b.kind === "card") return a.card === b.card;
  return a.kind === b.kind;
}

/** The prompt line under the piles. */
export function rummyPrompt(state: RummyState): string {
  if (state.ended === RUMMY_OUT) return "OUT! ALL SEVEN IN MELDS";
  if (state.ended === RUMMY_STOCK_OUT) return "THE STOCK IS EMPTY";
  if (state.ended) return "TIME";
  if (state.drew < 0) return rummyStateLevel(state).discardDraw ? "DRAW: TAP THE STOCK OR THE DISCARD" : "DRAW: TAP THE STOCK";
  return "DISCARD: TAP A CARD IN YOUR HAND";
}

export function drawRummy(ctx: CanvasRenderingContext2D, state: RummyState, size: CanvasSize, view?: RummyView): void {
  const W = RUMMY_WORLD_W;
  const H = RUMMY_WORLD_H;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  drawFelt(ctx, W, H);
  const live = state.ended === 0;
  const melded = state.ended === RUMMY_OUT ? RUMMY_HAND : rummyArrange(state.drew < 0 ? state.hand : state.rest).melded;

  drawChip(ctx, 10, 9, "MELDED", `${Math.min(RUMMY_HAND, melded)}/${RUMMY_HAND}`, { gold: state.ended === RUMMY_OUT });
  drawChip(ctx, W / 2, 9, "TURN", `${state.turns + (live ? 1 : 0)}`, { align: "center" });
  drawChip(ctx, W - 10, 9, "STOCK", `${state.stock.length - state.stockPos}`, { align: "right" });

  // The stock and the discard pile.
  ctx.fillStyle = "rgba(246,235,208,0.78)";
  ctx.font = `700 13px ${CARD_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STOCK", RUMMY_STOCK_X + RUMMY_PILE_W / 2, RUMMY_PILE_Y - 18);
  ctx.fillText("DISCARD", RUMMY_DISCARD_X + RUMMY_PILE_W / 2, RUMMY_PILE_Y - 18);
  const stockLeft = state.stock.length - state.stockPos;
  const stockGlow = live && rummyCanDraw(state, RUMMY_FROM_STOCK) ? (samePress(view?.pressed ?? null, { kind: "stock" }) ? 1 : 0.6) : 0;
  if (stockLeft > 0) {
    for (let k = Math.min(3, stockLeft) - 1; k >= 0; k--) drawCard(ctx, 0, RUMMY_STOCK_X + k * 3, RUMMY_PILE_Y - k * 3, RUMMY_PILE_W, RUMMY_PILE_H, { down: true, glow: k === 0 ? stockGlow : 0 });
  } else drawSlot(ctx, RUMMY_STOCK_X, RUMMY_PILE_Y, RUMMY_PILE_W, RUMMY_PILE_H, -1, "EMPTY");
  const top = state.pile[state.pile.length - 1];
  if (top !== undefined) {
    if (state.pile.length > 1) drawCard(ctx, state.pile[state.pile.length - 2]!, RUMMY_DISCARD_X + 4, RUMMY_PILE_Y + 3, RUMMY_PILE_W, RUMMY_PILE_H, { dim: 0.35 });
    const pileGlow = live && rummyCanDraw(state, RUMMY_FROM_DISCARD) ? (samePress(view?.pressed ?? null, { kind: "discard" }) ? 1 : 0.6) : 0;
    drawCard(ctx, top, RUMMY_DISCARD_X, RUMMY_PILE_Y, RUMMY_PILE_W, RUMMY_PILE_H, { glow: pileGlow });
  } else drawSlot(ctx, RUMMY_DISCARD_X, RUMMY_PILE_Y, RUMMY_PILE_W, RUMMY_PILE_H, -1, "EMPTY");
  if (!rummyStateLevel(state).discardDraw) {
    ctx.fillStyle = "rgba(246,235,208,0.6)";
    ctx.font = `600 12px ${CARD_FONT}`;
    ctx.fillText("STOCK ONLY", RUMMY_DISCARD_X + RUMMY_PILE_W / 2, RUMMY_PILE_Y + RUMMY_PILE_H + 16);
  }

  // The prompt.
  roundRect(ctx, 24, PROMPT_Y - 22, W - 48, 44, 22);
  ctx.fillStyle = state.ended === RUMMY_OUT ? "rgba(233,196,106,0.28)" : "rgba(3,8,22,0.55)";
  ctx.fill();
  ctx.fillStyle = state.ended === RUMMY_OUT ? "#F6E3A8" : "rgba(246,235,208,0.9)";
  ctx.font = `800 14px ${CARD_FONT}`;
  ctx.fillText(rummyPrompt(state), W / 2, PROMPT_Y);

  // The hand: a dark panel, the melds underlined, then the cards.
  roundRect(ctx, 14, RUMMY_HAND_Y - 70, W - 28, H - (RUMMY_HAND_Y - 70) - 14, 22);
  ctx.fillStyle = "rgba(3,8,22,0.5)";
  ctx.fill();
  ctx.fillStyle = "rgba(246,235,208,0.78)";
  ctx.font = `700 13px ${CARD_FONT}`;
  ctx.fillText("YOUR HAND", W / 2, RUMMY_HAND_Y - 48);
  const spots = rummyHandLayout(state);
  const a = rummyArrange(state.hand);
  const discardable = (c: number) => live && rummyCanDiscard(state, c);
  for (let m = 0; m < a.melds.length && rummyStateLevel(state).showMelds; m++) {
    const group = spots.filter((s) => s.meld === m);
    if (!group.length) continue;
    const x0 = group[0]!.x;
    const x1 = group[group.length - 1]!.x + RUMMY_CARD_W;
    const yLine = RUMMY_HAND_Y + RUMMY_CARD_H + 12;
    ctx.strokeStyle = "rgba(233,196,106,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + 2, yLine);
    ctx.lineTo(x1 - 2, yLine);
    ctx.stroke();
    ctx.fillStyle = "rgba(246,227,168,0.95)";
    ctx.font = `800 12px ${CARD_FONT}`;
    const isSet = a.melds[m]!.every((c) => rankOf(c) === rankOf(a.melds[m]![0]!));
    ctx.fillText(isSet ? "SET" : "RUN", (x0 + x1) / 2, yLine + 16);
  }
  for (const s of spots) {
    const pressed = samePress(view?.pressed ?? null, { kind: "card", card: s.card });
    const glow = pressed ? 1 : s.card === state.drawn ? 0.75 : 0;
    drawCard(ctx, s.card, s.x, s.y, RUMMY_CARD_W, RUMMY_CARD_H, { glow, dim: live && state.drew >= 0 && !discardable(s.card) ? 0.3 : 0 });
  }
  if (state.ended && state.ended !== RUMMY_OUT) {
    ctx.fillStyle = "rgba(246,235,208,0.82)";
    ctx.font = `700 13px ${CARD_FONT}`;
    ctx.fillText(`${rummyMeldedForScore(state)} OF 7 IN MELDS`, W / 2, H - 40);
  }
  ctx.restore();
}

export function rummyArtGame(level?: string | null, view?: RummyView): ArcadeGame<RummyState, ArcadeInputEvent | null> {
  return { ...rummyGameAt(level), draw: (ctx, state, size) => drawRummy(ctx, state, size, view) };
}
