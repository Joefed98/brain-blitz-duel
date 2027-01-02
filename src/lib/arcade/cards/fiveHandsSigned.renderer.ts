/**
 * Five Hands as Joe signed it (24 Dec 2026, the looks batch; display only, the sim is fiveHandsDraft.ts): five star tabs
 * over a 5 × 5 grid that fills the width, the pair to choose from as two big cards with the next pair standing greyed
 * behind them, the discard pile, and the brown "Poker hands" button. While a card is over a square its row and its
 * column are washed and framed in gold. fiveHandsRev 5 only: every older stamp keeps fiveHands.renderer.ts's tables.
 *
 * The star tabs are the columns' own buttons: once the grid is full they light, and a tap on a tab or anywhere in its
 * column names it. A star is gold only for the column being used, never for a promise the rules do not keep.
 */
import type { CanvasSize } from "../engine";
import { scoreOutcome } from "@/lib/roundEnd/types";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { reducedMotion } from "../art.renderer";
import { noteHud } from "../hudPlacement";
import { CARD_FONT, roundRect } from "./cards.renderer";
import { CardLayer } from "./realArt.renderer";
import {
  FH_HANDS_V3,
  FH_ROWS,
  FH_SLOTS,
  FH_TURNS,
  fhPickedHand,
  fhPicking,
  fhRowHand,
  type FhState,
} from "./fiveHands";
import { FH_SQUARES, fhDraftScore, fhGuideSquares, fhPair } from "./fiveHandsDraft";
import { fhHeld, type FhView } from "./fiveHands.renderer";
import {
  beat,
  drawBaize,
  drawSignedCard,
  SIGNED_H,
  TAP_FOOT,
  SIGNED_W,
  signedButton,
  signedCached,
  signedEnd,
  signedSlot,
  signedStar,
  signedView,
  type SignedBox,
  type SignedCardLook,
  type SignedEnd,
} from "./signedDeck.renderer";

/** The finishes' lengths, ms (src/puzzles/fiveHands.tsx registers them). */
export const FH_FINISH_MS = { win: 3400, loss: 3200 } as const;
/** The table's own word for the round end's outcome: a game with no finish line is won on its score (Joe, 24 Dec 2026). */
export const fhWon = (state: FhState): boolean =>
  state.ended !== 0 && scoreOutcome(fhDraftScore(state)).result === "win";

const GRID_INDEX = 0.19;
const BIG_INDEX = 0.181;

/** The table on a canvas `h` units tall. */
export interface FiveHandsTable {
  h: number;
  /** The star tabs' top; a tab is 47 × 17 over the middle of its column. */
  tabs: number;
  square: (sq: number) => SignedBox;
  /** The grid's foot. */
  foot: number;
  next: readonly [SignedBox, SignedBox];
  pair: readonly [SignedBox, SignedBox];
  discard: SignedBox;
  button: SignedBox;
  /** The middle of a stack's lowest chip at the finish. */
  chips: number;
}

/**
 * Measured off the signed pictures at 792 (390 × 844) and 639.6 (375 × 667); every height between is in proportion, and a
 * shorter table (a browser's bar showing) closes the grid up. `u`: units a CSS px, for the foot no card is tapped in.
 */
export function fiveHandsTable(h: number, u = 1): FiveHandsTable {
  const t = Math.max(-0.5, Math.min(1, (h - 639.6) / 152.4));
  const mix = (small: number, big: number) => small + (big - small) * t;
  const spare = Math.max(0, h - SIGNED_H);
  const foot16 = TAP_FOOT * u;
  const pairW = mix(108.4, 122);
  const pairY = Math.min(h - mix(163.6, 182) - spare * 0.4, h - foot16 - pairW * 1.41);
  // The next pair's corners stay in sight over this one's.
  const nextY = Math.min(h - mix(194.8, 224) - spare * 0.4, pairY - 25);
  const top = mix(31, 30) + spare * 0.2;
  const room = nextY - 1 - top;
  // Never under 28 units: a phone turned on its side leaves no room at all, and a card under 6 cannot be drawn (it threw).
  const tall = Math.max(28, Math.min(mix(57.6, 73) * 1.41, room / 5.08));
  const w = tall / 1.41;
  const left = mix(5, 4);
  const across = (SIGNED_W - left * 2 - w) / (FH_SLOTS - 1);
  const down = Math.min(mix(82.8, 106.2) + spare * 0.06, (room - tall) / (FH_ROWS - 1));
  const foot = top + down * (FH_ROWS - 1) + tall;
  const nextW = mix(52.6, 60);
  const card = (x: number, y: number, cw: number): SignedBox => ({ x, y, w: cw, h: cw * 1.41 });
  // Nothing is tapped on the pile, so it stands where the picture has it.
  const discard = card(mix(287.5, 295), h - mix(162.6, 181) - spare * 0.4, mix(56.6, 63));
  const bw = mix(86, 84);
  const bh = mix(46, 44.5);
  return {
    h,
    tabs: top - 25.6,
    square: (sq) => ({
      x: left + (sq % FH_SLOTS) * across,
      y: top + Math.floor(sq / FH_SLOTS) * down,
      w,
      h: tall,
    }),
    foot,
    next: [card(mix(37, 38), nextY, nextW), card(mix(155, 169), nextY, nextW)],
    pair: [card(mix(9, 7), pairY, pairW), card(mix(126.6, 138), pairY, pairW)],
    discard,
    button: {
      x: mix(272, 286),
      y: Math.min(h - mix(58, 55) - spare * 0.4, h - foot16 - bh),
      w: bw,
      h: bh,
    },
    chips: h - mix(72, 86) - spare * 0.4,
  };
}

const inside = (b: SignedBox, x: number, y: number, pad: number) =>
  x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;

/** The square under a point, or −1. */
export function fhSignedSquare(x: number, y: number, t: FiveHandsTable): number {
  for (let sq = 0; sq < FH_SQUARES; sq++) if (inside(t.square(sq), x, y, 1.6)) return sq;
  return -1;
}

/** The column under a point, its star tab counted, or −1 (the naming at the end). */
export function fhSignedColumn(x: number, y: number, t: FiveHandsTable): number {
  if (y > t.foot + 6) return -1;
  for (let k = 0; k < FH_SLOTS; k++) {
    const b = t.square(k);
    if (x >= b.x - 2 && x <= b.x + b.w + 2) return k;
  }
  return -1;
}

/** The pair's card under a point (0 left, 1 right), or −1. */
export const fhSignedPair = (x: number, y: number, t: FiveHandsTable): number =>
  t.pair.findIndex((b) => inside(b, x, y, 6));

export const fhSignedButton = (x: number, y: number, t: FiveHandsTable): boolean =>
  inside(t.button, x, y, 7);

/** The signed table keeps the shared layer for its caps and its reduced motion, and floats no words or points. */
const FIVEHANDS_SIGNED_FX: ArcadeFxSpec<FhState> = {
  game: "fivehands",
  world: "cards",
  width: SIGNED_W,
  height: SIGNED_H,
  shake: false,
  events: [],
};

export function drawFiveHandsSigned(
  ctx: CanvasRenderingContext2D,
  state: FhState,
  size: CanvasSize,
  view?: FhView,
): void {
  arcadeFx(ctx, FIVEHANDS_SIGNED_FX, state, () => table(ctx, state, size, view), {
    width: size.width,
    height: (size.width * SIGNED_H) / SIGNED_W,
  });
}

function table(
  ctx: CanvasRenderingContext2D,
  state: FhState,
  size: CanvasSize,
  view?: FhView,
): void {
  const { k, h, u } = signedView(size);
  const t = fiveHandsTable(h, u);
  if (view) view.layout = t;
  view?.motion?.fit(t.h);
  const won = fhWon(state);
  // A still of a finished run (the answer's picture, a replay's last frame) keeps every card face up.
  const end: SignedEnd | null = view
    ? signedEnd(
        ctx,
        "fivehands",
        state.ended !== 0,
        won,
        FH_FINISH_MS,
        state.finishTick || state.tick,
      )
    : state.ended
      ? { win: won, ms: 1e6 }
      : null;
  const now = view?.fx?.now() ?? 0;
  const still = !view || reducedMotion();
  const grid = state.grid!;
  const running = state.ended === 0 && state.turn < FH_TURNS;
  const picking = fhPicking(state);
  const held = fhHeld(state, view);
  const aim =
    running && view && (view.square ?? -1) >= 0 && grid[view.square!]! < 0 ? view.square! : -1;
  const hands = state.rows.map((row) => fhRowHand(row, state.rev));
  const picked = fhPickedHand(state);
  const made = hands.map((hand) => hand.points > 0);
  noteHud({ label: "TURN", value: `${Math.min(FH_TURNS, state.turn + 1)}/${FH_TURNS}` });
  noteHud({ label: "HANDS", value: `${made.filter(Boolean).length}/${FH_ROWS}` });

  ctx.save();
  ctx.scale(k, k);
  drawBaize(ctx, SIGNED_W, h);
  if (end && !end.win) {
    ctx.fillStyle = `rgba(1,20,28,${(made.filter(Boolean).length === FH_ROWS - 1 ? 0.14 : 0.3) * beat(end.ms, 200, 800)})`;
    ctx.fillRect(0, 0, SIGNED_W, h);
  }

  // The two lines a card is over, or the column being named.
  const pressed = picking ? (view?.pressedCol ?? -1) : -1;
  const named = picked.column;
  const col = aim >= 0 ? aim % FH_SLOTS : pressed >= 0 ? pressed : named;
  const row = aim >= 0 ? Math.floor(aim / FH_SLOTS) : -1;
  const colBox = col >= 0 ? line(t, col, false) : null;
  const rowBox = row >= 0 ? line(t, row * FH_SLOTS, true) : null;
  for (const b of [colBox, rowBox])
    if (b) {
      ctx.fillStyle = "rgba(248,165,45,0.3)";
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
  if (end) rowLights(ctx, t, made, end, false);

  const waiting = picking && !still ? 0.5 + 0.5 * Math.sin(now / 260) : picking ? 1 : 0;
  for (let c = 0; c < FH_SLOTS; c++) tab(ctx, t, c, c === col, waiting);

  const cards = new CardLayer<SignedCardLook>(
    ctx,
    view?.motion ?? null,
    (c, card, x, y, w, _h, look) => {
      const cw = widthAt(t, x, y, w);
      drawSignedCard(c, card, x, y, cw, cw * 1.41, {
        ...look,
        index: cw > t.next[0].w * 1.5 ? BIG_INDEX : GRID_INDEX,
      });
    },
  );
  const guide = held >= 0 ? fhGuideSquares(state, held) : [];
  const age = state.tick - state.lastTick;
  const fresh = state.ended === 0 && state.lastTick > 0 && age < 16 ? 1 - age / 16 : 0;
  for (let sq = 0; sq < FH_SQUARES; sq++) {
    const b = t.square(sq);
    const card = grid[sq]!;
    const r = Math.floor(sq / FH_SLOTS);
    if (card < 0) {
      well(ctx, b);
      signedSlot(ctx, b.x, b.y, b.w, b.h, {
        foot: 0.22,
        lit: guide.includes(sq) && sq !== aim ? 0.95 : 0,
        fine: true,
      });
      continue;
    }
    // A loss turns the rows that made nothing face down, card by card.
    const from = 330 + r * 200 + (sq % FH_SLOTS) * 90;
    const turn =
      end && view && !end.win && !made[r] ? Math.max(0, Math.min(1, (end.ms - from) / 240)) : 0;
    if (turn > 0) {
      const eased = turn * turn * (3 - 2 * turn);
      const hop = still ? 0 : Math.sin(Math.PI * eased);
      drawSignedCard(ctx, card, b.x, b.y - 7 * hop, b.w, b.h, {
        index: GRID_INDEX,
        lift: hop,
        down: eased > 0.5,
        flipW: Math.max(0.04, Math.abs(Math.cos(Math.PI * eased))),
        dim: 0.5 * beat(end!.ms, from + 120, 400),
        cold: true,
      });
      continue;
    }
    cards.card(card, card, b.x, b.y, b.w, b.h, {
      glow: state.lastSquare === sq ? fresh * fresh * (3 - 2 * fresh) : 0,
    });
  }

  // The wash lies over the cards and the empty squares too.
  ctx.fillStyle = "rgba(255,192,86,0.1)";
  for (const b of [colBox, rowBox]) if (b) ctx.fillRect(b.x, b.y, b.w, b.h);
  if (colBox && rowBox) frame(ctx, colBox, rowBox);
  else if (colBox && !end) frame(ctx, colBox, null);
  if (end) rowLights(ctx, t, made, end, true);

  // Under the grid: gone by the finish, when the chips come out.
  const away = end ? 1 - Math.max(0, Math.min(1, (end.ms - 300) / 1000)) : 1;
  if (away > 0) {
    ctx.save();
    ctx.globalAlpha *= away;
    discards(ctx, state, t, cards, away);
    if (!picking && named < 0 && state.turn < FH_TURNS)
      pair(ctx, state, t, cards, view, held, aim, now, still);
    signedButton(ctx, t.button, ["Poker", "hands"], { size: 15, held: view?.table === true });
    ctx.restore();
  }
  cards.flush();
  if (held >= 0 && (view?.drag || aim >= 0)) inHand(ctx, state, t, view!, held, aim);
  if (end) chips(ctx, t, hands, picked, end);
  if (!view && end) ribbons(ctx, t, hands);
  if (view) {
    const open = Boolean(view.table) && state.ended === 0;
    const since = stamp(view, "table", open ? 1 : 0, now);
    const up = still ? 1 : beat(now, since, 180);
    if (open || up < 1) handsPanel(ctx, t, open ? up : 1 - up);
    view.drawn = true;
  }
  ctx.restore();
}

/** When something first held a value this run, on the view's clock. */
function stamp(view: FhView, key: string, value: number, now: number): number {
  const marks = (view.marks ??= new Map());
  const seen = marks.get(key);
  if (seen?.value === value) return seen.at;
  const at = view.drawn ? now : -1e9;
  marks.set(key, { value, at });
  return at;
}

/** A moving card's width: it grows out of the next pair, and shrinks onto the grid or the discard pile. */
function widthAt(t: FiveHandsTable, x: number, y: number, w: number): number {
  const big = t.pair[0];
  const mid = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
  if (w === big.w) return mid(t.next[0].w, big.w, (y - t.next[0].y) / (big.y - t.next[0].y));
  if (w === t.discard.w) return mid(big.w, w, (x - t.pair[1].x) / (t.discard.x - t.pair[1].x));
  return mid(w, big.w, (y - (t.foot - t.square(0).h)) / (big.y - (t.foot - t.square(0).h)));
}

/** An empty square's depth: dark at the top, the cloth showing towards its foot. */
function well(ctx: CanvasRenderingContext2D, b: SignedBox): void {
  const g = ctx.createLinearGradient(0, b.y, b.w * 0.25, b.y + b.h);
  g.addColorStop(0, "rgba(0,12,10,0.66)");
  g.addColorStop(1, "rgba(0,24,16,0.03)");
  ctx.fillStyle = g;
  roundRect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, b.w * 0.08);
  ctx.fill();
  ctx.strokeStyle = "rgba(150,205,178,0.3)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

/** The whole row or column a square stands in. */
function line(t: FiveHandsTable, sq: number, across: boolean): SignedBox {
  const a = t.square(sq);
  if (across) return { x: 1.5, y: a.y - 2, w: SIGNED_W - 3, h: a.h + 4 };
  return { x: a.x - 2.5, y: a.y - 2, w: a.w + 5, h: t.foot - a.y + 4 };
}

/** Multiplied colour over cards already drawn. */
function tint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  colour: string | CanvasGradient,
): void {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = colour;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

/** The gold line round the two lit lines as one shape. */
function frame(ctx: CanvasRenderingContext2D, a: SignedBox, b: SignedBox | null): void {
  ctx.save();
  ctx.strokeStyle = "#FFD36E";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(255,196,80,0.55)";
  ctx.shadowBlur = 5;
  for (const [box, other] of [
    [a, b],
    [b, a],
  ] as const) {
    if (!box) continue;
    ctx.save();
    if (other) {
      // Only where the other line's box is not.
      ctx.beginPath();
      ctx.rect(-20, -20, SIGNED_W + 40, 2000);
      ctx.rect(other.x + 1, other.y + 1, other.w - 2, other.h - 2);
      ctx.clip("evenodd");
    }
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    ctx.restore();
  }
  ctx.restore();
}

/** A column's star tab: a dark well with a pale star; gold with a dark star when its column is lit. */
function tab(
  ctx: CanvasRenderingContext2D,
  t: FiveHandsTable,
  column: number,
  lit: boolean,
  waiting: number,
): void {
  const b = t.square(column);
  const w = 47;
  const x = b.x + b.w / 2 - w / 2;
  const y = t.tabs;
  const hgt = 17;
  ctx.save();
  ctx.beginPath();
  const r = 3.6;
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + hgt, r);
  ctx.arcTo(x + w, y + hgt, x, y + hgt, r);
  ctx.lineTo(x + w / 2 + 6, y + hgt);
  ctx.lineTo(x + w / 2, y + hgt + 3.8);
  ctx.lineTo(x + w / 2 - 6, y + hgt);
  ctx.arcTo(x, y + hgt, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (lit) {
    const g = ctx.createLinearGradient(0, y, 0, y + hgt);
    g.addColorStop(0, "#FFE39A");
    g.addColorStop(0.5, "#F6BE4C");
    g.addColorStop(1, "#D9922F");
    ctx.shadowColor = "rgba(255,196,80,0.5)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#FFE6A6";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  } else {
    ctx.fillStyle = "rgba(2,24,18,0.62)";
    ctx.fill();
    ctx.strokeStyle =
      waiting > 0 ? `rgba(255,211,110,${0.5 + 0.5 * waiting})` : "rgba(150,196,172,0.5)";
    ctx.lineWidth = waiting > 0 ? 1.7 : 1;
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 ? 2.8 : 6.6;
    ctx.lineTo(x + w / 2 + Math.cos(a) * rad, y + 9 + Math.sin(a) * rad);
  }
  ctx.closePath();
  if (lit) {
    ctx.fillStyle = "#5A3506";
    ctx.fill();
  } else {
    ctx.strokeStyle = waiting > 0 ? "#FFD98A" : "rgba(186,220,201,0.85)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();
}

/** The pair to choose from, and the next pair standing greyed behind it. */
function pair(
  ctx: CanvasRenderingContext2D,
  state: FhState,
  t: FiveHandsTable,
  cards: CardLayer<SignedCardLook>,
  view: FhView | undefined,
  held: number,
  aim: number,
  now: number,
  still: boolean,
): void {
  const turned = view ? stamp(view, "turn", state.turn, now) : 0;
  const up = still ? 1 : beat(now, turned + 120, 300);
  fhPair(state.deck, state.turn + 1)?.forEach((card, i) => {
    const b = t.next[i]!;
    const y = b.y + (1 - up) * 44;
    drawSignedCard(ctx, card, b.x, y, b.w, b.h, { index: GRID_INDEX });
    // Greyed as signed: a cool grey, darker down the card.
    const grey = ctx.createLinearGradient(b.x, y, b.x + b.w * 0.2, y + b.h);
    grey.addColorStop(0, "rgb(186,183,177)");
    grey.addColorStop(0.42, "rgb(158,158,151)");
    grey.addColorStop(1, "rgb(120,122,116)");
    tint(ctx, b.x, y, b.w, b.h, b.w * 0.085, grey);
    // Taken up into the pair next turn, it grows from here.
    view?.motion?.seed(card, b.x, b.y, false);
  });
  fhPair(state.deck, state.turn)!.forEach((card, i) => {
    const b = t.pair[i]!;
    if (held === i && (view?.drag || aim >= 0)) {
      ctx.fillStyle = "rgba(5,32,25,0.74)";
      roundRect(ctx, b.x, b.y, b.w, b.h, b.w * 0.08);
      ctx.fill();
      signedSlot(ctx, b.x, b.y, b.w, b.h);
      return;
    }
    const mine = held === i;
    cards.card(card, card, b.x, b.y - (mine ? 9 : 0), b.w, b.h, {
      glow: mine ? 1 : 0,
      lift: mine ? 1 : 0,
    });
  });
}

const LEAN = [0.012, -0.075, 0.065];
/** The cards turned down, the last on top, the ones under it at their own angles. */
function discards(
  ctx: CanvasRenderingContext2D,
  state: FhState,
  t: FiveHandsTable,
  cards: CardLayer<SignedCardLook>,
  away: number,
): void {
  const b = t.discard;
  const thrown = state.thrown!;
  if (!thrown.length) {
    signedSlot(ctx, b.x, b.y, b.w, b.h);
    ctx.save();
    ctx.fillStyle = "#B7D0C3";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Discard", b.x + b.w / 2, b.y + b.h / 2, b.w - 6);
    ctx.restore();
    return;
  }
  // As the pile fades only its top card is left, or the ones under would show through it.
  for (let i = Math.max(0, thrown.length - (away < 0.97 ? 1 : 3)); i < thrown.length; i++)
    cards.card(thrown[i]!, thrown[i]!, b.x, b.y, b.w, b.h, { turn: LEAN[i % 3]! });
}

/** The card in hand: over a square it settles in, a little askew on a gold ground; anywhere else it follows the finger. */
function inHand(
  ctx: CanvasRenderingContext2D,
  state: FhState,
  t: FiveHandsTable,
  view: FhView,
  held: number,
  aim: number,
): void {
  const card = fhPair(state.deck, state.turn)![held]!;
  const layer = new CardLayer<SignedCardLook>(
    ctx,
    view.motion ?? null,
    (c, id, x, y, w, _h, look) =>
      drawSignedCard(c, id, x, y, w, w * 1.41, { ...look, index: GRID_INDEX }),
  );
  if (aim >= 0) {
    const b = t.square(aim);
    ctx.save();
    const gold = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    gold.addColorStop(0, "#F8E6A8");
    gold.addColorStop(0.41, "#E2AC4D");
    gold.addColorStop(1, "#94783A");
    ctx.fillStyle = gold;
    ctx.shadowColor = "rgba(255,196,80,0.4)";
    ctx.shadowBlur = 5;
    ctx.fillRect(b.x - 2, b.y - 1.5, b.w + 4, b.h + 3);
    ctx.restore();
    const w = b.w * 0.91;
    layer.card(card, card, b.x + b.w * 0.055, b.y + b.h * 0.05, w, w * 1.41, {
      lift: 1,
      turn: 0.022,
    });
    layer.flush();
    return;
  }
  const { x, y } = view.drag!;
  const w = t.square(0).w;
  layer.card(card, card, x - w / 2, y - w * 0.8, w, w * 1.41, { glow: 1, lift: 1 }, true);
}

/** The rows that made a hand: a light behind each (`over` false), then its line on top; gold for a win, mint for a loss. */
function rowLights(
  ctx: CanvasRenderingContext2D,
  t: FiveHandsTable,
  made: readonly boolean[],
  end: SignedEnd,
  over: boolean,
): void {
  made.forEach((yes, r) => {
    const a = yes ? beat(end.ms, end.win ? 260 + r * 255 : 260 + r * 200, 300) : 0;
    if (a <= 0) return;
    const b = line(t, r * FH_SLOTS, true);
    if (!over) {
      // Light round the row, not in it: the cloth still shows between its cards.
      ctx.save();
      ctx.shadowColor = end.win ? `rgba(255,207,104,${0.95 * a})` : `rgba(140,240,192,${0.8 * a})`;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = end.win ? `rgba(255,214,120,${a})` : `rgba(155,242,203,${0.8 * a})`;
      ctx.lineWidth = 3;
      roundRect(ctx, b.x + 1, b.y, b.w - 2, b.h, 5);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const since = end.ms - (end.win ? 260 + r * 255 : 260 + r * 200);
    const fresh = 1 - beat(since, 200, 700);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = end.win ? "#FFDC86" : "#9BF2CB";
    // The light reaches in over the cards' edges, brightest as the row lights.
    ctx.save();
    roundRect(ctx, b.x, b.y, b.w, b.h, 5);
    ctx.clip();
    ctx.shadowColor = end.win
      ? `rgba(255,202,92,${0.55 + 0.4 * fresh})`
      : `rgba(130,236,188,${0.45 + 0.4 * fresh})`;
    ctx.shadowBlur = 10 + 12 * fresh;
    ctx.lineWidth = 2.4;
    roundRect(ctx, b.x, b.y, b.w, b.h, 5);
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 1.8 + 0.8 * fresh;
    roundRect(ctx, b.x + 0.5, b.y, b.w - 1, b.h, 5);
    ctx.stroke();
    ctx.restore();
    // A glint runs along its foot.
    if (since > 0 && since < 320 && !reducedMotion())
      signedStar(
        ctx,
        b.x + b.w * (since / 320),
        b.y + b.h,
        11,
        Math.sin((Math.PI * since) / 320) * 0.95,
      );
  });
}

const CHIP = 26;
function chip(ctx: CanvasRenderingContext2D, x: number, y: number, gold: boolean): void {
  signedCached(
    ctx,
    gold ? "chip-gold" : "chip-mint",
    x - CHIP,
    y - CHIP,
    CHIP * 2,
    CHIP * 2,
    5,
    (c) => {
      c.translate(CHIP, CHIP);
      const disc = (r: number, fill: string | CanvasGradient) => {
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.fillStyle = fill;
        c.fill();
      };
      c.save();
      c.translate(0, 1.6);
      disc(CHIP, "#0A1512");
      c.restore();
      const rim = c.createLinearGradient(0, -CHIP, 0, CHIP);
      rim.addColorStop(0, gold ? "#FFE08A" : "#A5F5D6");
      rim.addColorStop(1, gold ? "#EBB24C" : "#5CCBA5");
      disc(CHIP - 0.4, rim);
      c.strokeStyle = "#0C1B2C";
      c.lineWidth = 5;
      c.setLineDash([5.6, 6.03]);
      c.beginPath();
      c.arc(0, 0, CHIP - 4.4, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      disc(CHIP - 8.2, gold ? "#F2C463" : "#8CEBCB");
      disc(CHIP - 9, "#0C1B2C");
      c.strokeStyle = gold ? "#D9A84C" : "#6FD3B1";
      c.lineWidth = 0.8;
      c.beginPath();
      c.arc(0, 0, CHIP - 11, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#FFF6DC";
      c.font = `900 15px ${CARD_FONT}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("5", 0, 0.8);
    },
  );
}

/** Every hand made is paid out as a stack of five-point chips, the column's last; a light crosses each as it is done. */
function chips(
  ctx: CanvasRenderingContext2D,
  t: FiveHandsTable,
  hands: readonly { points: number }[],
  picked: { points: number; column: number },
  end: SignedEnd,
): void {
  const stacks = [...hands.map((hand) => hand.points), picked.column >= 0 ? picked.points : 0]
    .filter((points) => points > 0)
    .map((points) => Math.round(points / 5));
  const pitch = Math.min(125, SIGNED_W / Math.max(1, stacks.length));
  const step = Math.min(8.6, (t.chips - CHIP * 2 - t.foot - 14) / 9);
  stacks.forEach((count, i) => {
    const x = SIGNED_W / 2 + (i - (stacks.length - 1) / 2) * pitch;
    const from = 2050 + i * 90;
    for (let n = 0; n < count; n++) {
      const a = beat(end.ms, from + n * 44, 200);
      if (a <= 0) break;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, a * 2);
      chip(ctx, x, t.chips - n * step - (1 - a) * (1 - a) * 30 - (end.win ? 4 * Math.sin(Math.PI * a) : 0), end.win);
      ctx.restore();
    }
    const done = end.ms - from - count * 44 - 120;
    if (done > 0 && done < 520)
      signedStar(
        ctx,
        x + CHIP * 0.62,
        t.chips - (count - 1) * step - CHIP * 0.66,
        10,
        Math.sin((Math.PI * done) / 520),
      );
  });
}

/** The answer's picture names each hand made, as a gold ribbon over the foot of its row. */
function ribbons(
  ctx: CanvasRenderingContext2D,
  t: FiveHandsTable,
  hands: readonly { points: number; name: string }[],
): void {
  hands.forEach((hand, r) => {
    if (!hand.points) return;
    const b = t.square(r * FH_SLOTS);
    const y = b.y + b.h * 0.42;
    const hgt = 24;
    const g = ctx.createLinearGradient(0, y, 0, y + hgt);
    g.addColorStop(0, "#FFE7AE");
    g.addColorStop(0.6, "#F1C76C");
    g.addColorStop(1, "#D9A54A");
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    roundRect(ctx, 8, y, SIGNED_W - 16, hgt, 4);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#14202E";
    // 18: the table narrows on a short phone, and the names stay 10 px or more.
    ctx.font = `800 18px ${CARD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hand.name, SIGNED_W / 2, y + hgt / 2 + 1);
  });
}

/** What the "Poker hands" button opens: every hand, best first, and its points. */
function handsPanel(ctx: CanvasRenderingContext2D, t: FiveHandsTable, a: number): void {
  const lines = [...FH_HANDS_V3.map(([name, p]) => [name, p] as const), ["High card", 0] as const];
  const x = 26;
  const w = SIGNED_W - 52;
  const y = t.square(0).y + 6;
  const h = t.foot - y - 6;
  const pitch = (h - 26) / lines.length;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(SIGNED_W / 2, y + h);
  ctx.scale(0.94 + 0.06 * a, 0.94 + 0.06 * a);
  ctx.translate(-SIGNED_W / 2, -y - h);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  const wood = ctx.createLinearGradient(0, y, 0, y + h);
  wood.addColorStop(0, "#855333");
  wood.addColorStop(0.28, "#65391E");
  wood.addColorStop(1, "#3A1F12");
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#D9A54A";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 8);
  ctx.fillStyle = "#07291F";
  ctx.fill();
  ctx.strokeStyle = "rgba(217,165,74,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  lines.forEach(([name, p], i) => {
    const at = y + 13 + pitch * (i + 0.5);
    if (i) {
      ctx.fillStyle = "rgba(217,165,74,0.22)";
      ctx.fillRect(x + 20, at - pitch / 2, w - 40, 1);
    }
    ctx.font = `700 17px ${CARD_FONT}`;
    ctx.fillStyle = "#FFFAF0";
    ctx.textAlign = "left";
    ctx.fillText(name, x + 24, at + 1);
    ctx.font = `800 18px ${CARD_FONT}`;
    ctx.fillStyle = "#FFCF68";
    ctx.textAlign = "right";
    ctx.fillText(String(p), x + w - 24, at + 1);
  });
  ctx.restore();
}
