/**
 * Rummy Rush as Joe signed it (24 Dec 2026, the looks batch; display only, the sim is rummy.ts): the stock and the
 * discard pile large at the top with the turn against par beside them, the hand under them in two rows of big cards.
 * A set or run stands together with one gold light round the whole group. Going out, the last card lands on the pile,
 * the stock opens in a fan and each group fans gold; on the clock the groups are lit mint and every loose card turns
 * face down. rummyRev 2 only: rummyRev 1 keeps rummy.renderer.ts's table.
 *
 * No words on the table: the card just drawn stands a little proud, and a tap the rules refuse shakes that card (or, when
 * it is the piles' turn, lights them).
 */
import type { CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { reducedMotion } from "../art.renderer";
import { hudInWorld, noteHud } from "../hudPlacement";
import { rankOf, suitOf } from "./cards";
import { cardsLookNow } from "./cards.renderer";
import { roundEndNow } from "@/lib/roundEnd/moment";
import { CardLayer } from "./realArt.renderer";
import {
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_OUT,
  RUMMY_STOCK_OUT,
  rummyArrange,
  rummyCanDiscard,
  rummyCanDraw,
  type RummyState,
} from "./rummy";
import type { RummyCardSpot, RummyHit, RummyView } from "./rummy.renderer";
import {
  beat,
  drawBaize,
  drawSignedCard,
  signedCached,
  signedCount,
  signedEnd,
  signedHalo,
  signedSlot,
  signedStar,
  signedView,
  SIGNED_H,
  TAP_FOOT,
  SIGNED_W,
  type SignedBox,
  type SignedCardLook,
  type SignedEnd,
} from "./signedDeck.renderer";

/** The finishes' lengths, ms (src/puzzles/rummy.tsx registers them). */
export const RUMMY_FINISH_MS = { win: 3000, loss: 3000 } as const;

const CARD_W = 115;
const CARD_H = 162;
const EDGE = 8;
/** How far a loose card just drawn stands above its row. */
const PROUD = 10;
const INDEX = 0.178;

/** The signed table on a canvas `h` units tall: the places that move with its height. */
export interface RummySignedPlaces {
  h: number;
  stock: SignedBox;
  pile: SignedBox;
  /** The hand's two rows, their tops. */
  rows: readonly [number, number];
  /** The turn count's two lines. */
  count: { x: number; turn: number; par: number };
}

/** Measured off the signed pictures at 792 (390 × 844) and 639.6 (375 × 667); every height between is in proportion. */
export function rummyPlaces(h: number): RummySignedPlaces {
  const t = Math.max(0, Math.min(1, (h - 639.6) / 152.4));
  const mix = (small: number, big: number) => small + (big - small) * t;
  const spare = Math.max(0, h - SIGNED_H);
  // A shorter table (a browser's bar showing) shares what is left over the three rows of cards, its foot kept clear of taps.
  const foot = Math.max(39.1 * Math.min(1, (h - CARD_H * 3) / 153.6), (TAP_FOOT * SIGNED_W) / 320);
  const short = h < 639.6 ? Math.min(1, (h - CARD_H * 3 - foot) / 114.5) : 1;
  const top = mix(28.6, 55.5) * short + spare * 0.3;
  const card = (x: number): SignedBox => ({ x, y: top, w: CARD_W, h: CARD_H });
  return {
    h,
    stock: card(102),
    pile: card(231),
    rows:
      short < 1
        ? [top + CARD_H + 44.4 * short, top + CARD_H * 2 + 85.9 * short]
        : [mix(235, 306) + spare * 0.45, mix(438.5, 552) + spare * 0.6],
    count: { x: 67, turn: top + 70, par: top + 98.5 },
  };
}

export interface RummySignedLayout extends RummySignedPlaces {
  /** The sets and runs, each on a row of its own, their cards in order. */
  groups: number[][];
  /** Every card in drawing order; `meld` is its group, or −1. */
  spots: RummyCardSpot[];
}

const sorted = (m: readonly number[]): number[] =>
  [...m].sort((a, b) => (rankOf(a) === rankOf(b) ? suitOf(a) - suitOf(b) : rankOf(a) - rankOf(b)));

const memo = new WeakMap<object, RummySignedLayout>();

/**
 * Where every hand card is drawn. Two rows of up to four; a group keeps to one row, the shorter group first, and the
 * loose cards (lowest first) fill the first row, then the second.
 */
export function rummySignedLayout(state: RummyState, h: number): RummySignedLayout {
  const known = memo.get(state);
  if (known && known.h === h) return known;
  const places = rummyPlaces(h);
  const over = state.ended !== 0 && state.ended !== RUMMY_OUT;
  const hand = over ? state.rest : state.hand;
  const groups = rummyArrange(hand)
    .melds.map(sorted)
    .sort((a, b) => a.length - b.length || a[0]! - b[0]!);
  const inGroup = new Set(groups.flat());
  const loose = sorted(hand.filter((c) => !inGroup.has(c)));
  const rows: number[][] = [[...(groups[0] ?? [])], [...(groups[1] ?? [])]];
  // On the clock a lone group stands by itself, and every loose card turns down on the row below.
  const apart = over && groups.length === 1;
  while (!apart && loose.length && rows[0]!.length < 4) rows[0]!.push(loose.shift()!);
  rows[1]!.push(...loose);
  const spots: RummyCardSpot[] = [];
  rows.forEach((row, r) => {
    const n = row.length;
    if (!n) return;
    // Going out leaves the first group where it stood beside the last card.
    const lone = (apart || state.ended === RUMMY_OUT) && r === 0 && n < 4;
    const step = lone
      ? 83
      : Math.min(n === 4 ? 86.33 : 87.5, (SIGNED_W - EDGE * 2 - CARD_W) / Math.max(1, n - 1));
    const group = groups[r]?.length ?? 0;
    // Beside loose cards a group closes up a little, and the room it gives goes between them.
    const closer = group && group < n ? 3.3 : 0;
    const left = lone ? EDGE : (SIGNED_W - CARD_W - step * (n - 1)) / 2;
    row.forEach((card, i) => {
      const x = left + i * step - Math.min(i, group - 1) * closer * (i < group ? 1 : 0);
      const drawn = card === state.drawn && state.ended === 0 && i >= group;
      spots.push({
        card,
        x,
        y: places.rows[r]! - (drawn ? PROUD : 0),
        w: CARD_W,
        h: CARD_H,
        meld: i < group ? r : -1,
      });
    });
  });
  const layout: RummySignedLayout = { ...places, groups, spots };
  memo.set(state, layout);
  return layout;
}

/** What a point is on: a hand card (its part that shows), the stock, the discard pile, or nothing. */
export function rummySignedHit(state: RummyState, x: number, y: number, h: number): RummyHit {
  const { spots, stock, pile } = rummySignedLayout(state, h);
  for (let i = spots.length - 1; i >= 0; i--) {
    const s = spots[i]!;
    if (x >= s.x - 2 && x <= s.x + s.w + 2 && y >= s.y - 6 && y <= s.y + s.h + 10)
      return { kind: "card", card: s.card };
  }
  const on = (b: SignedBox, left: number, right: number) =>
    x >= b.x - left && x <= b.x + b.w + right && y >= b.y - 14 && y <= b.y + b.h + 14;
  if (on(stock, 14, 7)) return { kind: "stock" };
  if (on(pile, 7, 14)) return { kind: "discard" };
  return null;
}

/** The signed table keeps the shared layer for its caps and its reduced motion, and floats no words or points. */
export const RUMMY_SIGNED_FX: ArcadeFxSpec<RummyState> = {
  game: "rummy",
  world: "cards",
  width: SIGNED_W,
  height: SIGNED_H,
  shake: false,
  events: [],
};

export function drawRummySigned(
  ctx: CanvasRenderingContext2D,
  state: RummyState,
  size: CanvasSize,
  view?: RummyView,
): void {
  arcadeFx(ctx, RUMMY_SIGNED_FX, state, () => table(ctx, state, size, view), {
    width: size.width,
    height: (size.width * SIGNED_H) / SIGNED_W,
  });
}

/** When something first held a value this run (long ago when it already did as the table was first drawn). */
function stamp(view: RummyView, key: string, value: string | number, now: number): number {
  const marks = (view.marks ??= new Map());
  const seen = marks.get(key);
  if (seen?.value === value) return seen.at;
  const at = view.drawn ? now : -1e9;
  marks.set(key, { value, at });
  return at;
}

/** The sets and runs the live table ended with, for the performance box to stand on its ledges. A picture only, never a figure. */
let endedGroups: readonly number[][] = [];
export const rummyEndedGroups = (): readonly number[][] => endedGroups;

const LEAN = [-0.062, 0.046];

// The last motion to settle is the glow around a new group, after the deal has slid in.
const GROUP_DELAY = 140;
const GROUP_LIGHT = 320;
type LastTable = {
  view: RummyView;
  state: RummyState;
  w: number;
  h: number;
  cssWidth: number;
  cssHeight: number;
  inWorld: boolean;
  look: ReturnType<typeof cardsLookNow>;
  changedAt: number;
  settled: boolean;
};
const lastTables = new WeakMap<HTMLCanvasElement, LastTable>();

/** The stage owns its persistent canvas. Replays and stills can be drawing into any surface, always repaint those. */
function keepTable(ctx: CanvasRenderingContext2D, s: RummyState, view: RummyView | undefined, size: CanvasSize, now: number): boolean {
  const canvas = ctx.canvas;
  if (!view || !canvas?.isConnected || typeof document === "undefined") return false;
  const prev = lastTables.get(canvas);
  const inWorld = hudInWorld();
  const look = cardsLookNow();
  if (s.ended || view.pressed || document.fonts?.status === "loading" || roundEndNow("rummy")) {
    if (prev) {
      prev.settled = false;
      prev.changedAt = now;
    }
    return false;
  }
  if (
    prev && prev.view === view && prev.w === canvas.width && prev.h === canvas.height && prev.look === look &&
    prev.cssWidth === size.width && prev.cssHeight === size.height &&
    prev.inWorld === inWorld && prev.state.hand === s.hand && prev.state.pile === s.pile && prev.state.rejects === s.rejects
  ) {
    if (prev.settled) return true;
    // Let the completed animation paint once, even when an unusually long frame took us past its end.
    prev.settled = now - prev.changedAt >= GROUP_DELAY + GROUP_LIGHT;
    return false;
  }
  if (!prev) canvas.addEventListener("contextrestored", () => lastTables.delete(canvas), { once: true });
  lastTables.set(canvas, {
    view, state: s, w: canvas.width, h: canvas.height, cssWidth: size.width, cssHeight: size.height,
    look, inWorld, changedAt: now, settled: false,
  });
  return false;
}

function table(
  ctx: CanvasRenderingContext2D,
  state: RummyState,
  size: CanvasSize,
  view?: RummyView,
): void {
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  if (keepTable(ctx, state, view, size, now)) {
    noteCounts(state, true);
    return;
  }
  const { k, h } = signedView(size);
  const t = rummySignedLayout(state, h);
  if (view) {
    view.h = h;
    endedGroups = state.ended ? t.groups : [];
  }
  view?.motion?.fit(h);
  const won = state.ended === RUMMY_OUT;
  // A still of a finished run (the answer's picture, a replay's last frame) holds the finish's last frame.
  const end: SignedEnd | null = view
    ? signedEnd(
        ctx,
        "rummy",
        state.ended !== 0,
        won,
        RUMMY_FINISH_MS,
        state.finishTick || state.tick,
      )
    : state.ended
      ? { win: won, ms: won ? RUMMY_FINISH_MS.win : RUMMY_FINISH_MS.loss }
      : null;
  const still = !view || reducedMotion();
  const live = state.ended === 0;
  const lost = end && !end.win ? beat(end.ms, 150, 700) : 0;
  const open = end?.win ? opening(end.ms) : 0;

  ctx.save();
  ctx.scale(k, k);
  drawBaize(ctx, SIGNED_W, h);
  if (end) mood(ctx, t, end, lost, open);

  // A refused tap: the card shakes, or the piles light when it was their turn.
  const refused = view && !still ? beat(now, stamp(view, "refused", state.rejects, now), 380) : 1;
  const shake = refused < 1 ? Math.sin(refused * Math.PI * 5) * 5 * (1 - refused) : 0;
  const ask = refused < 1 && live && state.drew < 0 ? Math.sin(Math.PI * refused) : 0;
  const pressed = view?.pressed ?? null;
  const dim = 0.56 * lost;

  /** On the clock each loose card turns down in its turn, the last first. */
  const loose = t.spots.filter((s) => s.meld < 0).map((s) => s.card);
  const turned = (card: number): number => {
    const i = loose.indexOf(card);
    if (!end || end.win || i < 0) return 0;
    // A saved finish has no live view. It holds the same face-down loose cards as the clock's last beat.
    if (!view) return 1;
    const apart = Math.min(340, 2000 / Math.max(1, loose.length - 1));
    return beat(end.ms, 480 + (loose.length - 1 - i) * apart, 360);
  };
  const cards = new CardLayer<SignedCardLook>(
    ctx,
    view?.motion ?? null,
    (c, card, x, y, w, hgt, look) => {
      const over = turned(card);
      drawSignedCard(c, card, x, y, w, hgt, {
        ...look,
        index: INDEX,
        ...(over > 0
          ? {
              down: over >= 0.5,
              flipW: Math.max(0.04, Math.abs(Math.cos(Math.PI * over))),
              dim: 0.4 * Math.max(0, over * 2 - 1),
              cold: true,
            }
          : {}),
      });
    },
  );

  // The discard pile, the cards under its top at their own angles; it slides under the stock as that fans out.
  const { stock, pile } = t;
  const top = state.pile.length - 1;
  const piled = view ? stamp(view, "pile", state.pile.length, now) : 0;
  const gone = open > 0 ? Math.min(1, open * 2.4) : 0;
  if (gone < 1) {
    ctx.save();
    ctx.globalAlpha *= 1 - gone;
    if (top < 0) signedSlot(ctx, pile.x, pile.y, pile.w, pile.h);
    for (let i = Math.max(0, top - 2); i < top && !gone; i++) {
      const lean = LEAN[i % 2]! * (i === top - 1 && !still ? beat(now, piled, 260) : 1);
      drawSignedCard(ctx, state.pile[i]!, pile.x + 0.5, pile.y + 3.5, pile.w, pile.h, {
        index: INDEX,
        turn: lean,
        dim,
        cold: true,
      });
    }
    if (top >= 0) {
      const held = pressed?.kind === "discard" && rummyCanDraw(state, RUMMY_FROM_DISCARD);
      cards.card(state.pile[top]!, state.pile[top]!, pile.x, pile.y, pile.w, pile.h, {
        dim,
        cold: true,
        glow: held ? 1 : ask * 0.8,
        lift: held ? 1 : 0,
      });
    }
    ctx.restore();
  }

  const left = state.stock.length - state.stockPos;
  if (open > 0 && open < 0.2) {
    ctx.save();
    ctx.globalAlpha *= 1 - open * 5;
    depth(ctx, stock, Math.min(3, left - 1), dim);
    ctx.restore();
  }
  if (open > 0) fan(ctx, t, Math.max(1, left), open, bend(end!.ms));
  else if (left > 0) {
    depth(ctx, stock, Math.min(3, left - 1), dim);
    const held = pressed?.kind === "stock" && rummyCanDraw(state, RUMMY_FROM_STOCK);
    drawSignedCard(ctx, -1, stock.x, stock.y, stock.w, stock.h, {
      dim,
      cold: true,
      glow: held ? 1 : ask * 0.8,
    });
    // The next card waits face down on the stock, so a draw slides it from there and turns it.
    view?.motion?.seed(state.stock[state.stockPos]!, stock.x, stock.y, true);
  } else signedSlot(ctx, stock.x, stock.y, stock.w, stock.h);

  counts(ctx, state, t, lost, gone, live);

  // The hand: a light round each group, then its cards.
  if (!open || end!.ms < 600)
    t.groups.forEach((group, g) => {
      const on = t.spots.filter((s) => s.meld === g);
      const first = on[0]!;
      const lastX = on[on.length - 1]!.x;
      const met = view ? stamp(view, `group${g}`, group.join(), now) : 0;
      const a = still ? 1 : beat(now, met + GROUP_DELAY, GROUP_LIGHT);
      signedHalo(
        ctx,
        first.x,
        t.rows[g]!,
        lastX - first.x + CARD_W,
        CARD_H,
        0.95 * a * (1 - lost) * (1 - beat(end?.win ? end.ms : 0, 400, 180)),
      );
      if (lost > 0)
        signedHalo(
          ctx,
          first.x + 2.5,
          t.rows[g]! + 2.5,
          lastX - first.x + CARD_W - 5,
          CARD_H - 5,
          0.9 * lost,
          true,
        );
    });
  if (end?.win && open > 0) goldFans(ctx, t, end, open);
  else
    for (const s of t.spots) {
      const mine = pressed?.kind === "card" && pressed.card === s.card;
      const held = mine && rummyCanDiscard(state, s.card);
      const nudged = shake && view?.last?.kind === "card" && view.last.card === s.card ? shake : 0;
      cards.card(
        s.card,
        s.card,
        s.x + nudged,
        s.y,
        s.w,
        s.h,
        {
          glow: held ? 1 : 0,
          lift: held ? 1 : 0,
          mint: s.meld >= 0 ? 0.95 * lost : 0,
          rim: 1.7,
          spill: ["mint", s.meld >= 0 && t.groups[s.meld]!.at(-1) !== s.card ? lost : 0],
        },
        nudged !== 0,
      );
    }
  cards.flush();
  if (end && !end.win && view) {
    // A light crosses the groups that counted.
    const spots = t.spots.filter((s) => s.meld >= 0);
    spots.forEach((s, i) => glint(ctx, s.x + 24, s.y - 1, end.ms - 620 - i * 190));
  }
  ctx.restore();
  if (view) view.drawn = true;
}

/** How far apart the fans are, 0–1: slow off the mark, there by 1.3 s. */
function opening(ms: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, (ms - 560) / 720)));
}

/** How far they bend: with the opening, a quarter past it at 1.2 s, settled by 1.9 s. */
function bend(ms: number): number {
  const u = Math.max(0, Math.min(1, (ms - 760) / 1140));
  return opening(ms) * (1 + 0.25 * Math.sin(Math.PI * u ** 0.72) ** 2);
}

/** A star that opens and closes over 420 ms. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, ms: number): void {
  if (ms <= 0 || ms >= 420) return;
  const a = Math.sin((Math.PI * ms) / 420);
  signedStar(ctx, x, y, 13 * a, a);
}

/** The edges of the cards under the stock's top one. */
function depth(ctx: CanvasRenderingContext2D, b: SignedBox, n: number, dim: number): void {
  if (n <= 0) return;
  signedCached(ctx, `stock${n}`, b.x, b.y, b.w, b.h, 12, (c) => {
    for (let i = n; i > 0; i--) {
      c.beginPath();
      c.roundRect(0.2, i * 2.6 + 0.4, b.w - 0.4, b.h, b.w * 0.085);
      c.fillStyle = i % 2 ? "#FBF1DC" : "#F1E6CD";
      c.fill();
      c.strokeStyle = "rgba(92,74,44,0.55)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  });
  if (dim <= 0) return;
  ctx.fillStyle = `rgba(4,21,34,${dim})`;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y + 3, b.w, b.h + n * 2.6 - 2.6, b.w * 0.085);
  ctx.fill();
}

/** Keep the desktop panel up to date even while holding the settled felt. */
function noteCounts(state: RummyState, live: boolean): number {
  const turn = state.turns + (state.ended === RUMMY_OUT || state.ended === RUMMY_STOCK_OUT ? 0 : 1);
  const melded = rummyArrange(live && state.drew < 0 ? state.hand : state.rest).melded;
  noteHud({ label: "TURN", value: String(turn) });
  noteHud({ label: "PAR", value: String(state.par ?? 0) });
  noteHud({ label: "STOCK", value: String(state.stock.length - state.stockPos) });
  noteHud({
    label: "MELDED",
    value: `${state.ended === RUMMY_OUT ? RUMMY_HAND : Math.min(RUMMY_HAND, melded)}/${RUMMY_HAND}`,
  });
  return turn;
}

/** The turn being played over the deal's par, bold white on the baize. */
function counts(
  ctx: CanvasRenderingContext2D,
  state: RummyState,
  t: RummySignedLayout,
  lost: number,
  gone: number,
  live: boolean,
): void {
  const turn = noteCounts(state, live);
  if (!hudInWorld() || gone >= 1) return;
  ctx.save();
  ctx.globalAlpha *= (1 - gone) * (1 - 0.5 * lost);
  signedCount(ctx, String(turn), t.count.x, t.count.turn, 37, 60);
  ctx.globalAlpha *= 0.86;
  signedCount(ctx, `/ ${state.par ?? 0}`, t.count.x, t.count.par, 18, 60);
  ctx.restore();
}

/** The table's light at the end: warm round the groups of a win; on the clock the piles go dark and the groups glow mint. */
function mood(
  ctx: CanvasRenderingContext2D,
  t: RummySignedLayout,
  end: SignedEnd,
  lost: number,
  open: number,
): void {
  const pool = (y: number, a: number, rgb: string, r = 235) => {
    if (a <= 0) return;
    const g = ctx.createRadialGradient(SIGNED_W / 2, y, 30, SIGNED_W / 2, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 235, SIGNED_W, 470);
  };
  const lit = t.groups.map((_, g) => t.rows[g]! + CARD_H / 2);
  if (end.win) {
    // The cloth falls back a little so the gold light tells.
    ctx.fillStyle = `rgba(2,22,17,${0.3 * open})`;
    ctx.fillRect(0, 0, SIGNED_W, t.h);
    for (const y of lit) pool(y - 6, 0.1 * open, "196,176,72");
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, t.h);
  const foot = (t.rows[0] - 14) / t.h;
  g.addColorStop(0, `rgba(1,20,28,${0.62 * lost})`);
  g.addColorStop(Math.max(0, foot - 0.09), `rgba(1,20,28,${0.6 * lost})`);
  g.addColorStop(foot, `rgba(1,20,28,${0.3 * lost})`);
  g.addColorStop(1, `rgba(1,20,28,${0.5 * lost})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIGNED_W, t.h);
  for (const y of lit) pool(y, 0.26 * lost, "70,205,125", 190);
}

/** The stock opening into its fan, a back for every card left in it. */
function fan(
  ctx: CanvasRenderingContext2D,
  t: RummySignedLayout,
  n: number,
  open: number,
  bent: number,
): void {
  const b = t.stock;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const x = cx + (194.7 + u * 113.9 - cx) * open;
    const y = cy - 16.6 * open + 21 * u * u * bent;
    drawSignedCard(ctx, -1, x - b.w / 2, y - b.h / 2, b.w, b.h, {
      turn: u * 0.162 * bent,
      flat: i > 0,
    });
  }
  if (open < 1)
    signedStar(
      ctx,
      cx + 60 + 90 * open,
      b.y - 8,
      15 * Math.max(0, Math.sin(Math.PI * open)),
      1 - open,
    );
}

/** Each group fanned in the hand, gold at every edge. */
function goldFans(
  ctx: CanvasRenderingContext2D,
  t: RummySignedLayout,
  end: SignedEnd,
  open: number,
): void {
  const small = Math.max(0, Math.min(1, (SIGNED_H - t.h) / 152.4));
  let seen = 0;
  const bent = bend(end.ms);
  t.groups.forEach((group, g) => {
    const n = group.length;
    const half = n === 3 ? 90.2 : Math.min(119, 108.5 + (n - 4) * 6);
    const sag = n === 3 ? 15 : 18.7;
    const mid = t.rows[g]! + CARD_H / 2 + (g === 0 ? -30.4 + 18 * small : -5.3 - 2 * small);
    group.forEach((card, i) => {
      const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const from = t.spots.find((s) => s.card === card)!;
      const x = from.x + (SIGNED_W / 2 + u * half - CARD_W / 2 - from.x) * open;
      const y = from.y + (mid - CARD_H / 2 - from.y) * open + sag * u * u * bent;
      const a = beat(end.ms, 420 + seen * 70, 420);
      // A gold light on the cloth behind each card.
      ctx.save();
      ctx.globalAlpha *= 0.34 * a;
      ctx.translate(x + CARD_W / 2, y + CARD_H / 2);
      ctx.rotate(u * 0.157 * bent);
      signedCached(ctx, "fanlight", -CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 34, (c) => {
        const scale = c.getTransform?.().a ?? 1;
        c.shadowColor = "rgba(255,190,76,0.9)";
        c.shadowBlur = 34 * scale;
        c.fillStyle = "#FFC858";
        c.fillRect(4, 4, CARD_W - 8, CARD_H - 8);
      });
      ctx.restore();
      drawSignedCard(ctx, card, x, y, CARD_W, CARD_H, {
        index: INDEX,
        turn: u * 0.157 * bent,
        spill: ["gold", i < n - 1 ? 0.5 * a : 0],
        glow: a,
        rim: 1.8,
        lift: 0.35 * open,
      });
      glint(ctx, x + 26 + u * 10, y + 3 - u * 6, end.ms - 900 - seen * 150);
      seen++;
    });
  });
}
