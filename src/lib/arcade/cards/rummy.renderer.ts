/**
 * Rummy Rush's art and layout (Dec 2026, rummyRev 1; display only, the sim is rummy.ts), built to the signed-off gallery
 * (docs/mockups/rummyrush-gallery/, Joe 14 Dec 2026) on the Cards & Board table: the lit green baize inside a wood rail
 * (drawTableFelt), brass plaques for turn, stock and melded (tableStats), the stock and the discard at the top with
 * engraved labels and a small prompt pill under them, the melds laid in the middle as tagged spreads ("RUN · 4–7 ♠",
 * "SET · NINES") on a faint lit patch, and the loose cards along the bottom edge. On Hard and Expert (no melds shown)
 * every card stays in the bottom row in suit order and the middle shows the table's lamp only.
 *
 * Finishes on the felt (the live stage's view alone; reveals, replays and stills draw the table as it stands):
 *  - Going out: the spreads open up, a row each, lit gold, the last discard lands on the pile, sparks, and one small
 *    juice line "RUMMY! · OUT IN n TURNS"; then the RUN BANKED marquee with the run's parts.
 *  - The buzzer (or an empty stock): the melds stay lit, the cards left over dim under a red outline with their points
 *    on their row, a small red "TIME · …" pill; then RUN BANKED.
 *
 * `rummyHit` reads the same layout as the draw, so what is tapped is what is drawn. Nothing here writes to the sim.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { reducedMotion } from "../art.renderer";
import { finishPlaqueAge } from "../finishPlaque.renderer";
import { CARD_FONT, roundRect } from "./cards.renderer";
import { drawSparks } from "./cardsFx.renderer";
import { CardLayer, CardMotion, cardHeightFor, drawTableFelt } from "./realArt.renderer";
import { tableSlot, tableStats } from "./table.renderer";
import { DECK, rankOf, suitOf } from "./cards";
import {
  RUMMY_CORE_MAX,
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_OUT,
  RUMMY_STOCK_OUT,
  rummyArrange,
  rummyCanDiscard,
  rummyCanDraw,
  rummyCardPoints,
  rummyGameAt,
  rummyIsOut,
  rummyMeldedForScore,
  rummyStateLevel,
  rummyStdParts,
  type RummyState,
} from "./rummy";

export const RUMMY_WORLD_W = 414;
export const RUMMY_WORLD_H = 772;
/** The play screen's colour behind the world: the table's wood. */
export const RUMMY_BG = "#4a2814";

/* ---------------------------------------------------------------- Layout (world units) */

const W = RUMMY_WORLD_W;
const H = RUMMY_WORLD_H;
/** The felt: drawTableFelt's mat, 4 px in from the sides, from y 38 to the world's bottom less 7. */
const FELT_TOP = 38;
const FELT_BOTTOM = H - 7;
const FELT_L = 4;
const FELT_W = W - 8;

export const RUMMY_PILE_W = 104;
export const RUMMY_PILE_H = cardHeightFor(RUMMY_PILE_W);
export const RUMMY_PILE_Y = FELT_TOP + 42;
export const RUMMY_STOCK_X = Math.round(W / 2 - RUMMY_PILE_W - 14);
export const RUMMY_DISCARD_X = Math.round(W / 2 + 14);
/** The spreads' cards and the loose row's (the gallery's 84 and 80 px, +38 % on the signed card games' 55 px). */
export const RUMMY_MELD_W = 84;
export const RUMMY_MELD_H = cardHeightFor(RUMMY_MELD_W);
export const RUMMY_CARD_W = 80;
export const RUMMY_CARD_H = cardHeightFor(RUMMY_CARD_W);
const RUN_STEP = 0.42;
const LABEL_H = 20;
const PILE_LABEL_Y = RUMMY_PILE_Y + RUMMY_PILE_H + 16;
const PROMPT_Y = PILE_LABEL_Y + 34;
/** The loose row sits on the felt's bottom edge. */
export const RUMMY_HAND_Y = FELT_BOTTOM - RUMMY_CARD_H - 16;
const LOOSE_HEAD_Y = RUMMY_HAND_Y - 12;
/** The spreads centre between the prompt and the loose row's heading. */
const MELD_Y = Math.round((PROMPT_Y + 16 + LOOSE_HEAD_Y - LABEL_H) / 2 - (RUMMY_MELD_H - LABEL_H) / 2);

const SUIT_SIGN = ["♠", "♥", "♦", "♣"];
const RANK_NAME = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const RANK_WORD = ["", "ACES", "TWOS", "THREES", "FOURS", "FIVES", "SIXES", "SEVENS", "EIGHTS", "NINES", "TENS", "JACKS", "QUEENS", "KINGS"];

/** A card's short name, e.g. "9♥". */
export function rummyCardName(card: number): string {
  return `${RANK_NAME[rankOf(card)]}${SUIT_SIGN[suitOf(card)] ?? ""}`;
}

/** Is this meld a set (one rank)? */
export function rummyIsSet(meld: readonly number[]): boolean {
  return meld.length > 1 && meld.every((c) => rankOf(c) === rankOf(meld[0]!));
}

/** A meld's tag: "SET · NINES" or "RUN · 4–7 ♠". */
export function rummyMeldTag(meld: readonly number[]): string {
  if (rummyIsSet(meld)) return `SET · ${RANK_WORD[rankOf(meld[0]!)]}`;
  const sorted = [...meld].sort((a, b) => rankOf(a) - rankOf(b));
  return `RUN · ${RANK_NAME[rankOf(sorted[0]!)]}–${RANK_NAME[rankOf(sorted[sorted.length - 1]!)]} ${SUIT_SIGN[suitOf(sorted[0]!)]}`;
}

/** The hand the table shows: the hand as held, or after the buzzer the seven that counted. */
function shownHand(state: RummyState): number[] {
  return state.ended && state.ended !== RUMMY_OUT ? state.rest : state.hand;
}

export interface RummyCardSpot {
  card: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The meld it sits in (an index into `rummyTableLayout().melds`), or -1 for the loose row. */
  meld: number;
}

export interface RummyTable {
  /** The spreads: their cards in order and their mat (tag box included). */
  melds: { cards: number[]; mat: { x: number; y: number; w: number; h: number }; tag: string }[];
  loose: number[];
  /** Every card in drawing order (a later card over an earlier one). */
  spots: RummyCardSpot[];
  /** Melds shown at this level (Easy, Normal). */
  showMelds: boolean;
  /** Gone out: the spreads a row each, fanned wider. */
  out: boolean;
}

const tableMemo = new WeakMap<object, RummyTable>();

/** Where every hand card is drawn: the spreads in the middle, the loose cards along the bottom. */
export function rummyTableLayout(state: RummyState): RummyTable {
  const memo = tableMemo.get(state);
  if (memo) return memo;
  const hand = shownHand(state);
  const showMelds = rummyStateLevel(state).showMelds || state.ended !== 0;
  const out = state.ended === RUMMY_OUT;
  const a = rummyArrange(hand);
  const meldCards = showMelds
    ? a.melds.map((m) => (rummyIsSet(m) ? [...m].sort((x, y) => suitOf(x) - suitOf(y)) : [...m].sort((x, y) => rankOf(x) - rankOf(y))))
    : [];
  const inMeld = new Set(meldCards.flat());
  const loose = showMelds ? hand.filter((c) => !inMeld.has(c)).sort((x, y) => rankOf(x) - rankOf(y) || suitOf(x) - suitOf(y)) : [...hand].sort((x, y) => suitOf(x) - suitOf(y) || rankOf(x) - rankOf(y));
  const spots: RummyCardSpot[] = [];
  const melds: RummyTable["melds"] = [];
  const mw = RUMMY_MELD_W;
  const mh = RUMMY_MELD_H;
  if (meldCards.length) {
    if (out) {
      // Going out: each spread on its own row, fanned wider, the rows centred in the felt below the piles.
      const longest = Math.max(2, ...meldCards.map((m) => m.length));
      const step = Math.min(0.62, (FELT_W - 40 - mw) / (longest - 1) / mw);
      const rowH = mh + LABEL_H + 22;
      const top = Math.round((PROMPT_Y - 10 + FELT_BOTTOM - 40 - meldCards.length * rowH) / 2) + LABEL_H;
      meldCards.forEach((m, i) => {
        const w = mw + (m.length - 1) * mw * step;
        const x = Math.round(W / 2 - w / 2);
        const y = top + i * rowH;
        melds.push({ cards: m, mat: { x: x - 6, y: y - LABEL_H - 4, w: w + 12, h: mh + LABEL_H + 12 }, tag: rummyMeldTag(m) });
        m.forEach((c, k) => spots.push({ card: c, x: x + k * mw * step, y, w: mw, h: mh, meld: i }));
      });
    } else {
      // Side by side, the fan closing up if two long melds would overrun the felt.
      const room = FELT_W - 24 - (meldCards.length - 1) * 16;
      const cards = meldCards.reduce((n, m) => n + m.length - 1, 0);
      const step = Math.min(RUN_STEP, (room - meldCards.length * mw) / Math.max(1, cards) / mw);
      const widths = meldCards.map((m) => mw + (m.length - 1) * mw * step);
      const total = widths.reduce((s, w) => s + w, 0) + (meldCards.length - 1) * 16;
      let x = Math.round((W - total) / 2);
      meldCards.forEach((m, i) => {
        const w = widths[i]!;
        melds.push({ cards: m, mat: { x: x - 6, y: MELD_Y - LABEL_H - 4, w: w + 12, h: mh + LABEL_H + 12 }, tag: rummyMeldTag(m) });
        m.forEach((c, k) => spots.push({ card: c, x: x + k * mw * step, y: MELD_Y, w: mw, h: mh, meld: i }));
        x += w + 16;
      });
    }
  }
  if (loose.length) {
    const lw = RUMMY_CARD_W;
    const step = Math.min(lw + 6, (FELT_W - 16 - lw) / Math.max(1, loose.length - 1));
    const rowW = lw + (loose.length - 1) * step;
    const lx = Math.round((W - rowW) / 2);
    loose.forEach((c, k) => spots.push({ card: c, x: lx + k * step, y: RUMMY_HAND_Y, w: lw, h: RUMMY_CARD_H, meld: -1 }));
  }
  // The card just drawn sits lifted in its place.
  for (const s of spots) if (s.card === state.drawn && !state.ended) s.y -= 12;
  const table: RummyTable = { melds, loose, spots, showMelds, out };
  tableMemo.set(state, table);
  return table;
}

/** Where each hand card is drawn (the layout's spots, kept for the shots and checks). */
export function rummyHandLayout(state: RummyState): RummyCardSpot[] {
  return rummyTableLayout(state).spots;
}

export type RummyHit = { kind: "stock" } | { kind: "discard" } | { kind: "card"; card: number } | null;

/** What a tap at world (x, y) lands on: a hand card (its visible part), the stock, the discard pile, or nothing. */
export function rummyHit(state: RummyState, x: number, y: number): RummyHit {
  const spots = rummyTableLayout(state).spots;
  for (let i = spots.length - 1; i >= 0; i--) {
    const s = spots[i]!;
    const next = spots[i + 1];
    // A card under the next one in its spread or row shows only its left strip.
    const covered = next && next.meld === s.meld && next.y === s.y;
    const right = covered ? Math.min(s.x + s.w, next.x) : s.x + s.w;
    if (x >= s.x - 2 && x <= right + (covered ? 0 : 2) && y >= s.y - 4 && y <= s.y + s.h + 10) return { kind: "card", card: s.card };
  }
  const slop = 14;
  const inPile = (px: number) => x >= px - slop && x <= px + RUMMY_PILE_W + slop && y >= RUMMY_PILE_Y - slop && y <= RUMMY_PILE_Y + RUMMY_PILE_H + slop;
  if (inPile(RUMMY_STOCK_X)) return { kind: "stock" };
  if (inPile(RUMMY_DISCARD_X)) return { kind: "discard" };
  return null;
}

export interface RummyView {
  /** A hand card or pile held under the finger (display only). */
  pressed: RummyHit;
  /** The live stage's card motion; none on reveals and replays. */
  motion?: CardMotion;
}

export function rummyNewView(): RummyView {
  return { pressed: null, motion: new CardMotion() };
}

function samePress(a: RummyHit, b: RummyHit): boolean {
  if (!a || !b) return false;
  if (a.kind === "card" && b.kind === "card") return a.card === b.card;
  return a.kind === b.kind;
}

/* ---------------------------------------------------------------- One away (Easy and Normal) */

const outsMemo = new Map<string, number[]>();

/** The cards not in the hand that would take a seven-card hand out on the next draw (sorted), or [] (memoised). */
export function rummyOuts(hand: readonly number[]): number[] {
  if (hand.length !== RUMMY_HAND) return [];
  const key = [...hand].sort((a, b) => a - b).join(",");
  const memo = outsMemo.get(key);
  if (memo) return memo;
  const outs: number[] = [];
  // Every card that goes out with one discard (a hand four melded with a pair can be one away: a third to the pair).
  for (let c = 0; c < DECK; c++) {
    if (hand.includes(c)) continue;
    const eight = [...hand, c];
    for (let k = 0; k < eight.length; k++) {
      if (eight[k] === c) continue;
      if (rummyIsOut(eight.filter((_, j) => j !== k))) {
        outs.push(c);
        break;
      }
    }
  }
  if (outsMemo.size > 2_000) outsMemo.clear();
  outsMemo.set(key, outs);
  return outs;
}

/** The prompt pill's words and tone. */
export function rummyPrompt(state: RummyState): { text: string; tone: "plain" | "gold" | "red" } {
  if (state.ended === RUMMY_OUT) return { text: "", tone: "gold" };
  if (state.ended) {
    const short = RUMMY_HAND - rummyMeldedForScore(state);
    const lead = state.ended === RUMMY_STOCK_OUT ? "STOCK EMPTY" : "TIME";
    return { text: `${lead} · ${short === 1 ? "ONE CARD" : `${short} CARDS`} SHORT`, tone: "red" };
  }
  if (state.drew < 0) {
    const level = rummyStateLevel(state);
    if (level.showMelds) {
      const outs = rummyOuts(state.hand);
      if (outs.length) {
        const names = outs.map(rummyCardName);
        const said = names.length <= 3 ? names.slice(0, -1).join(", ") + (names.length > 1 ? " OR " : "") + names[names.length - 1] : `${names.length} CARDS WIN`;
        return { text: `ONE AWAY · ${said}`, tone: "gold" };
      }
    }
    return { text: level.discardDraw ? "DRAW · TAP THE STOCK OR THE DISCARD" : "DRAW · TAP THE STOCK", tone: "plain" };
  }
  return { text: "DISCARD · TAP A CARD", tone: "plain" };
}

/* ---------------------------------------------------------------- Painters */

/** Text at most `maxW` wide: the font shrinks to fit (never under 10 px), never cut. */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, weight = 800, spacing = 1): void {
  let s = size;
  for (; s > 10; s -= 0.5) {
    ctx.font = `${weight} ${s}px ${CARD_FONT}`;
    if (ctx.measureText(text).width + spacing * text.length <= maxW) break;
  }
  ctx.font = `${weight} ${s}px ${CARD_FONT}`;
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
  ctx.fillText(text, x, y);
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
}

function pill(ctx: CanvasRenderingContext2D, text: string, cy: number, tone: "plain" | "gold" | "red"): void {
  ctx.save();
  ctx.font = `800 14px ${CARD_FONT}`;
  const maxW = FELT_W - 40;
  const tw = Math.min(maxW, ctx.measureText(text).width + text.length * 1.4);
  const w = tw + 28;
  const h = 28;
  roundRect(ctx, W / 2 - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = tone === "red" ? "rgba(26,8,10,0.78)" : "rgba(6,22,10,0.72)";
  ctx.fill();
  if (tone !== "plain") {
    ctx.strokeStyle = tone === "red" ? "rgba(255,120,130,0.75)" : "rgba(242,199,92,0.7)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = tone === "red" ? "#FFC9CE" : "#F6E3A8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fitText(ctx, text, W / 2, cy + 1, maxW, 14, 800, 1.4);
  ctx.restore();
}

function engraved(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: CanvasTextAlign = "center", colour = "rgba(246,227,168,0.92)", maxW = 200): void {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = colour;
  fitText(ctx, text, x, y, maxW, 14, 800, 1.6);
  ctx.restore();
}

function meldMat(ctx: CanvasRenderingContext2D, mat: { x: number; y: number; w: number; h: number }, tag: string, lit: boolean): void {
  ctx.save();
  roundRect(ctx, mat.x, mat.y, mat.w, mat.h, 10);
  if (lit) {
    ctx.shadowColor = "rgba(255,214,110,0.55)";
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = lit ? "rgba(255,230,160,0.10)" : "rgba(255,255,255,0.045)";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? "rgba(255,222,140,0.85)" : "rgba(233,210,150,0.42)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#F6E3A8";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  fitText(ctx, tag, mat.x + 8, mat.y + LABEL_H / 2 + 3, mat.w - 14, 13, 800, 1.4);
  ctx.restore();
}

/** The red outline round a card left over at the buzzer. */
function warnOutline(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, Math.max(5, w * 0.09));
  ctx.strokeStyle = "rgba(255,110,125,0.95)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------- The finish timing */

/** The RUMMY! scene before RUN BANKED, ms (the buzzer's lit-melds beat is shorter). */
export const RUMMY_OUT_SCENE_MS = 1600;
export const RUMMY_BUZZER_SCENE_MS = 500;
/** RUN BANKED's own time on screen beyond the shared plaque hold after going out: its four rows land one by one and the
 * score counts up. */
export const RUMMY_BANKED_READ_MS = 1500;
/** The same after the buzzer: shorter, so the scene, the plaque (its score full at 2.0 s) and this read (2.4 s in all) fit
 * before the round's clock hands over to the reveal. */
export const RUMMY_BUZZER_READ_MS = 400;

/** Does this state end on the table's finish (going out, the buzzer, an empty stock)? */
export const rummyShowsFinish = (state: RummyState): boolean => state.ended !== 0;

/* ---------------------------------------------------------------- The shared success layer */

/** The shared success layer: a miss (a tap that does nothing) puffs; the finishes are the table's own, so no banner. */
export const RUMMY_FX: ArcadeFxSpec<RummyState> = {
  game: "rummy",
  world: "cards",
  width: RUMMY_WORLD_W,
  height: RUMMY_WORLD_H,
  shake: false,
  events: [],
  misses: [{ count: (s) => s.rejects }],
};

/* ---------------------------------------------------------------- The draw */

export function drawRummy(ctx: CanvasRenderingContext2D, state: RummyState, size: CanvasSize, view?: RummyView): void {
  arcadeFx(ctx, RUMMY_FX, state, () => drawRummyWorld(ctx, state, size, view), size);
  if (view && rummyShowsFinish(state)) drawRummyFinish(ctx, state, size);
}

function drawRummyWorld(ctx: CanvasRenderingContext2D, state: RummyState, size: CanvasSize, view?: RummyView): void {
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  drawTableFelt(ctx, W, H, FELT_BOTTOM);
  const live = state.ended === 0;
  const out = state.ended === RUMMY_OUT;
  const hand = shownHand(state);
  const melded = out ? RUMMY_HAND : Math.min(RUMMY_HAND, rummyArrange(state.drew < 0 || state.ended ? hand : state.rest).melded);
  tableStats(ctx, W, [["TURN", String(state.turns + (live ? 1 : 0))], ["STOCK", String(state.stock.length - state.stockPos)], ["MELDED", `${melded}/${RUMMY_HAND}`]]);
  const cards = new CardLayer(ctx, view?.motion ?? null);
  const pressed = view?.pressed ?? null;

  // The piles: the stock (face down, its depth drawn) and the discard (face up), engraved labels under them.
  const pw = RUMMY_PILE_W;
  const ph = RUMMY_PILE_H;
  const stockLeft = state.stock.length - state.stockPos;
  if (stockLeft > 0) {
    for (let k = Math.min(3, stockLeft - 1); k >= 1; k--) cards.card(-10 - k, -1, RUMMY_STOCK_X - k * 1.2, RUMMY_PILE_Y - k * 1.4, pw, ph, { down: true }, true);
    const glow = live && rummyCanDraw(state, RUMMY_FROM_STOCK) && state.drew < 0 ? (samePress(pressed, { kind: "stock" }) ? 1 : 0.45) : 0;
    // The next stock card waits on the stock, face down, so a draw slides it from there.
    const next = state.stock[state.stockPos]!;
    cards.card(next, next, RUMMY_STOCK_X, RUMMY_PILE_Y, pw, ph, { down: true, glow, lift: 0.4 });
  } else tableSlot(ctx, RUMMY_STOCK_X, RUMMY_PILE_Y, pw, ph, -1, "EMPTY");
  engraved(ctx, "STOCK", RUMMY_STOCK_X + pw / 2, PILE_LABEL_Y);
  const top = state.pile[state.pile.length - 1];
  const under = state.pile[state.pile.length - 2];
  if (under !== undefined) cards.card(under, under, RUMMY_DISCARD_X, RUMMY_PILE_Y, pw, ph, {}, true);
  if (top !== undefined) {
    const one = live && state.drew < 0 && rummyStateLevel(state).showMelds && rummyOuts(state.hand).includes(top);
    const glow = live && state.drew < 0 && rummyCanDraw(state, RUMMY_FROM_DISCARD) ? (samePress(pressed, { kind: "discard" }) ? 1 : one ? 0.9 : 0) : 0;
    cards.card(top, top, RUMMY_DISCARD_X, RUMMY_PILE_Y, pw, ph, { glow, lift: 0.4 });
  } else tableSlot(ctx, RUMMY_DISCARD_X, RUMMY_PILE_Y, pw, ph, -1, "EMPTY");
  engraved(ctx, rummyStateLevel(state).discardDraw ? "DISCARD" : "DISCARD · STOCK ONLY", RUMMY_DISCARD_X + pw / 2, PILE_LABEL_Y, "center", "rgba(246,227,168,0.92)", pw + 40);

  // The prompt: a small pill under the piles (never a banner).
  const prompt = rummyPrompt(state);
  if (prompt.text) pill(ctx, prompt.text, PROMPT_Y, prompt.tone);

  // The spreads, their mats under them; on Easy and Normal an empty mat says so.
  const table = rummyTableLayout(state);
  const lit = !live;
  if (table.showMelds && !table.melds.length) {
    const y = MELD_Y - LABEL_H - 4;
    ctx.save();
    roundRect(ctx, FELT_L + 12, y, FELT_W - 24, RUMMY_MELD_H + LABEL_H + 12, 10);
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "rgba(233,210,150,0.32)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    engraved(ctx, "NO MELDS YET", W / 2, y + (RUMMY_MELD_H + LABEL_H + 12) / 2, "center", "rgba(246,227,168,0.55)", FELT_W - 60);
  }
  for (const m of table.melds) meldMat(ctx, m.mat, m.tag, lit);
  // The loose row's heading: at the buzzer the cards left over, their points.
  if (table.loose.length) {
    const n = table.loose.length;
    const word = `${n} ${n === 1 ? "CARD" : "CARDS"}`;
    const warn = Boolean(state.ended) && !out;
    const pts = table.loose.reduce((s, c) => s + rummyCardPoints(c), 0);
    const head = warn ? `LEFT IN HAND · ${word} · ${pts} PTS` : table.showMelds ? `LOOSE · ${word}` : `YOUR HAND · ${word}`;
    engraved(ctx, head, FELT_L + 12, LOOSE_HEAD_Y - 8, "left", warn ? "rgba(255,190,196,0.95)" : "rgba(214,236,214,0.78)", FELT_W - 24);
  }
  const discardable = (c: number) => live && rummyCanDiscard(state, c);
  const looseWarn = Boolean(state.ended) && !out;
  for (const s of table.spots) {
    const isPressed = samePress(pressed, { kind: "card", card: s.card });
    const drawn = live && s.card === state.drawn;
    const glow = isPressed ? 1 : drawn ? 0.85 : lit && s.meld >= 0 ? 0.55 : 0;
    const dim = live && state.drew >= 0 && !discardable(s.card) ? 0.3 : looseWarn && s.meld < 0 ? 0.42 : 0;
    cards.card(s.card, s.card, s.x, s.y, s.w, s.h, { glow, dim, lift: drawn || isPressed ? 0.8 : 0 });
    if (looseWarn && s.meld < 0) warnOutline(ctx, s.x, s.y, s.w, s.h);
  }
  cards.flush();

  if (out) {
    const lastY = table.melds.length ? table.melds[table.melds.length - 1]!.mat.y + table.melds[table.melds.length - 1]!.mat.h : MELD_Y + RUMMY_MELD_H;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,200,90,0.75)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#FFE7A6";
    fitText(ctx, `RUMMY! · OUT IN ${state.turns} TURN${state.turns === 1 ? "" : "S"}`, W / 2, lastY + 22, FELT_W - 40, 16, 900, 1.6);
    ctx.restore();
    if (view && !reducedMotion()) {
      const age = finishPlaqueAge(ctx, state.finishTick || state.tick, "rummy");
      const first = table.melds[0]?.mat;
      if (first) {
        const cy = (first.y + lastY) / 2;
        const k = Math.max(0, Math.min(1, age / RUMMY_OUT_SCENE_MS));
        drawSparks(ctx, W / 2, cy, k, FELT_W * 0.46, 22, "#FFE7A6");
      }
    }
  }
  ctx.restore();
}

/** RUN BANKED: the run's parts as the sim scores them (the same figures the server's replay keeps), the score once. */
function drawRummyFinish(ctx: CanvasRenderingContext2D, state: RummyState, size: CanvasSize): void {
  const out = state.ended === RUMMY_OUT;
  const age = finishPlaqueAge(ctx, state.finishTick || state.tick, "rummy") - (out ? RUMMY_OUT_SCENE_MS : RUMMY_BUZZER_SCENE_MS);
  if (age < 0) return;
  const parts = rummyStdParts(state) ?? [];
  const score = rummyGameAt(rummyStateLevel(state).name).score(state);
  const table = rummyTableLayout(state);
  const line = table.melds.length
    ? table.melds.map((m) => (rummyIsSet(m.cards) ? `set of ${RANK_WORD[rankOf(m.cards[0]!)]!.toLowerCase()}` : `run ${m.tag.slice(6).toLowerCase()}`)).join(" · ")
    : "No melds";
  const lineCap = line.charAt(0).toUpperCase() + line.slice(1);
  const melded = rummyMeldedForScore(state);
  const left = out ? [] : table.loose;
  const rows: [string, string][] = out
    ? parts.map((p) =>
        p.key === "core"
          ? ["Melded", `${melded} of ${RUMMY_HAND} · ${p.points}`]
          : p.key === "quick"
            ? [`Quick out · ${state.turns} turns`, String(p.points)]
            : p.key === "speed"
              ? [`Speed · ${(state.finishTick / 60).toFixed(1)} s`, String(p.points)]
              : [p.label, String(p.points)],
      )
    : [
        ["Melded", `${melded} of ${RUMMY_HAND} · ${parts[0]?.points ?? Math.floor((RUMMY_CORE_MAX * melded) / RUMMY_HAND)}`],
        ["Went out", "0"],
        ["Left in hand", `${left.map(rummyCardName).join(" ")} · ${left.reduce((s, c) => s + rummyCardPoints(c), 0)} pts`],
      ];
  paintBanked(ctx, size.width, size.height, age, reducedMotion(), out ? lineCap : `${state.ended === RUMMY_STOCK_OUT ? "Stock empty" : "The buzzer"} · ${RUMMY_HAND - melded === 1 ? "one card" : `${RUMMY_HAND - melded} cards`} short`, rows, score);
}

/** The Cards & Board marquee (table.renderer's tableFinish), its rows label left and value right, the score last. */
function paintBanked(ctx: CanvasRenderingContext2D, w: number, h: number, ms: number, still: boolean, sub: string, rows: [string, string][], score: number): void {
  const t = still ? 10000 : ms;
  const ease = (a: number) => 1 - (1 - Math.max(0, Math.min(1, a))) ** 3;
  const rowH = 34;
  const height = 104 + rows.length * rowH + 46;
  const top = Math.round(h * 0.34 - height / 2 + 40);
  const bottom = top + height;
  ctx.save();
  ctx.fillStyle = `rgba(6,8,16,${0.6 * ease(t / 260)})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = Math.min(1, t / 220);
  const face = ctx.createLinearGradient(0, top, 0, bottom);
  face.addColorStop(0, "rgba(10,6,20,0.94)");
  face.addColorStop(0.55, "rgba(10,6,20,0.94)");
  face.addColorStop(1, "rgba(114,40,73,0.85)");
  ctx.fillStyle = face;
  ctx.fillRect(8, top, w - 16, height);
  for (const edge of [top, bottom]) {
    ctx.fillStyle = "#ff5c93";
    ctx.shadowColor = "#ff5c93";
    ctx.shadowBlur = 16;
    ctx.fillRect(8, edge - 1.5, w - 16, 3);
    ctx.shadowBlur = 0;
    for (let x = 14, i = 0; x < w - 14; x += 10, i++) {
      ctx.fillStyle = i % 3 === (edge === top ? 0 : 1) ? "#fff" : "rgba(255,92,147,0.55)";
      ctx.fillRect(x, edge + (edge === top ? -9 : 6), 3, 3);
    }
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "#ff5c93";
  ctx.shadowBlur = 12;
  fitText(ctx, "RUN BANKED", w / 2, top + 36, w - 40, 30, 900, 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#b5c6dd";
  fitText(ctx, sub, w / 2, top + 66, w - 40, 16, 700, 0);
  const x0 = 26;
  const x1 = w - 26;
  rows.forEach(([label, value], i) => {
    const age = t - 380 - i * 170;
    if (age <= 0) return;
    const y = top + 100 + i * rowH;
    ctx.save();
    ctx.globalAlpha = ease(age / 260);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x0 - 2, y + rowH / 2, x1 - x0 + 4, 1);
    ctx.font = `800 16px ${CARD_FONT}`;
    const vw = Math.min((x1 - x0) * 0.55, ctx.measureText(value).width);
    ctx.fillStyle = "#eef2ff";
    ctx.textAlign = "right";
    fitText(ctx, value, x1, y, (x1 - x0) * 0.55, 16, 800, 0);
    ctx.fillStyle = "#b5c6dd";
    ctx.textAlign = "left";
    fitText(ctx, label, x0, y, x1 - x0 - vw - 12, 16, 700, 0);
    ctx.restore();
  });
  const sy = top + 100 + rows.length * rowH + 4;
  const age = t - 380 - rows.length * 170;
  if (age > 0) {
    ctx.globalAlpha = ease(age / 260);
    ctx.textAlign = "left";
    ctx.fillStyle = "#eef2ff";
    fitText(ctx, "Score", x0, sy, 120, 17, 900, 0);
    ctx.textAlign = "right";
    ctx.fillStyle = "#e2c07a";
    ctx.font = `900 30px ${CARD_FONT}`;
    ctx.fillText(String(Math.round(score * ease(age / 600))), x1, sy + 1);
  }
  ctx.restore();
}

export function rummyArtGame(level?: string | null, view?: RummyView): ArcadeGame<RummyState, ArcadeInputEvent | null> {
  return { ...rummyGameAt(level), draw: (ctx, state, size) => drawRummy(ctx, state, size, view) };
}

export { RUMMY_FROM_DISCARD, RUMMY_FROM_STOCK };
