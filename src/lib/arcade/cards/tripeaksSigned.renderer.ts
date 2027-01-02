/**
 * Summit as Joe signed it (24 Dec 2026, the looks batch; display only, the sim is tripeaks.ts): three peaks of tall
 * cards over the baize, covered ones in khaki shade but readable; the stock with its next card showing above the back,
 * the waste, and one park slot. The draws against par sit under the stock and the run beside the waste, bold white. A
 * peak that is cleared stands up behind the cards as a golden mountain. tripeaksRev 8 only: every older stamp keeps
 * tripeaks.renderer.ts's table.
 *
 * No words and no buttons: the park slot is its own button. Tap it and it lights, with every card that can be parked;
 * tap one of those (or drag any open card there) and it is parked. A parked card that can be played rises out of the slot.
 */
import type { CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { reducedMotion } from "../art.renderer";
import { hudInWorld, noteHud } from "../hudPlacement";
import { CardLayer } from "./realArt.renderer";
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
  SIGNED_W,
  type SignedBox,
  type SignedCardLook,
  type SignedEnd,
} from "./signedDeck.renderer";
import {
  summitCanPark,
  summitParkPlays,
  TP_CARDS,
  TP_PARK_PILE,
  TP_ROWS,
  TP_STOCK_PILE,
  summitSeen,
  TP_REV_PLAN,
  summitLevelOfState,
  summitRunPay,
  tpFree,
  tpGlows,
  tpPlayable,
  type TpState,
} from "./tripeaks";
import { noticeTripeaks, tpHolds, type TpView } from "./tripeaks.renderer";

/** The finishes' lengths, ms (src/puzzles/tripeaks.tsx registers them). */
export const TP_FINISH_MS = { win: 3000, loss: 3000 } as const;

const PEAK_INDEX = 0.262;
const PILE_INDEX = 0.262;
/** Between the three peaks, and between neighbours inside a peak's upper rows. */
const PEAK_PITCH = 131.4;
const STEP = 20.4;

/** The table on a canvas `h` units tall. */
export interface SummitTable {
  h: number;
  /** A peak card, the four rows' tops. */
  w: number;
  tall: number;
  rowY: (row: number) => number;
  stock: SignedBox;
  waste: SignedBox;
  slot: SignedBox;
  /** How far the next stock card stands above the back. */
  peek: number;
  /** tripeaksRev 9: how far the first of the three stock cards on show stands above the back, and each after it above that. */
  fan: { first: number; step: number };
  /** How far a playable parked card stands out of its slot. */
  lift: number;
}

/**
 * Measured off the signed pictures at 792 (390 × 844) and 639.6 (375 × 667); every height between is in proportion, and a
 * shorter table (a browser's bar showing) closes the peaks' rows up, so their top cards stay on it.
 */
export function summitTable(h: number): SummitTable {
  const t = Math.max(-0.5, Math.min(1, (h - 639.6) / 152.4));
  const mix = (small: number, big: number) => small + (big - small) * t;
  const spare = Math.max(0, h - SIGNED_H);
  const w = mix(75.4, 78);
  const pw = mix(77.5, 87);
  const ph = pw * 1.4;
  const pileY = h - mix(151.6, 163) - spare * 0.35;
  const lift = mix(76.5, 107.5);
  const top = Math.max(2, mix(16.6, 60)) + spare * 0.25;
  const pitch = Math.min(
    mix(91.6, 105) + spare * 0.08,
    h < 639.6 ? (pileY - lift - 15.1 - top - w * 1.4) / 3 : Infinity,
  );
  return {
    h,
    w,
    tall: w * 1.4,
    rowY: (row) => top + row * pitch,
    stock: { x: mix(22.5, 17.5), y: pileY, w: pw, h: ph },
    waste: { x: mix(137, 132.3), y: pileY, w: pw, h: ph },
    slot: { x: mix(290, 286.4), y: pileY, w: pw, h: ph },
    peek: mix(52, 57.5),
    fan: { first: (lift + 8) * 0.4, step: (lift + 8) * 0.3 },
    lift,
  };
}

/** A peak card's box. */
export function summitCardBox(i: number, t: SummitTable): SignedBox {
  const row = TP_ROWS.findIndex(([from, to]) => i >= from && i < to);
  const j = i - TP_ROWS[row]![0];
  const x =
    row === 3
      ? 4 + j * ((SIGNED_W - 8 - t.w) / 9)
      : 4 +
        (78 - t.w) / 2 +
        Math.floor(j / (row + 1)) * PEAK_PITCH +
        (j % (row + 1)) * STEP +
        (2 - row) * (STEP / 2);
  return { x, y: t.rowY(row), w: t.w, h: t.tall };
}

/** The parked card's box: in its slot, or standing out of it when it can be played. */
export function summitParkBox(state: TpState, t: SummitTable): SignedBox & { up: boolean } {
  const up = state.ended === 0 && summitParkPlays(state) && tpGlows(state);
  return up
    ? { x: t.slot.x, y: t.slot.y - t.lift, w: t.slot.w, h: t.slot.h, up }
    : { ...t.slot, up };
}

const inside = (b: SignedBox, x: number, y: number, pad = 0) =>
  x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;

/** What a point is on: a peak card, TP_STOCK_PILE, TP_PARK_PILE (the slot, filled or not), or −1. */
export function summitSignedHit(state: TpState, x: number, y: number, t: SummitTable): number {
  for (let i = TP_CARDS - 1; i >= 0; i--)
    if (!state.cleared[i] && inside(summitCardBox(i, t), x, y)) return i;
  if (x >= t.slot.x - 12 && y >= Math.min(t.slot.y, summitParkBox(state, t).y) - 10)
    return TP_PARK_PILE;
  if (x <= t.stock.x + t.stock.w + 12 && y >= t.stock.y - (summitSeen(state) > 1 ? t.fan.first + 2 * t.fan.step : t.peek) - 8)
    return TP_STOCK_PILE;
  return -1;
}

/** Whether a point is over the waste (a drag's drop), or the park. */
export const summitOverWaste = (x: number, y: number, t: SummitTable): boolean =>
  x >= t.waste.x - 14 && x <= t.slot.x - 18 && y >= t.waste.y - 34;
export const summitOverPark = (x: number, y: number, t: SummitTable): boolean =>
  x >= t.slot.x - 14 && y >= t.slot.y - 40;

/** The signed table keeps the shared layer for its caps and its reduced motion, and floats no words or points. */
export const TRIPEAKS_SIGNED_FX: ArcadeFxSpec<TpState> = {
  game: "tripeaks",
  world: "cards",
  width: SIGNED_W,
  height: SIGNED_H,
  shake: false,
  events: [],
};

export function drawTripeaksSigned(
  ctx: CanvasRenderingContext2D,
  state: TpState,
  size: CanvasSize,
  view?: TpView,
): void {
  arcadeFx(ctx, TRIPEAKS_SIGNED_FX, state, () => table(ctx, state, size, view), {
    width: size.width,
    height: (size.width * SIGNED_H) / SIGNED_W,
  });
}

function table(
  ctx: CanvasRenderingContext2D,
  state: TpState,
  size: CanvasSize,
  view?: TpView,
): void {
  const { k, h } = signedView(size);
  const t = summitTable(h);
  if (view) view.table = t;
  view?.motion?.fit(h);
  const won = state.ended === 1;
  // A still of a cleared table (the answer's picture, a replay's last frame) holds the win's last frame.
  const end: SignedEnd | null = view
    ? signedEnd(
        ctx,
        "tripeaks",
        state.ended !== 0,
        won,
        TP_FINISH_MS,
        state.finishTick || state.tick,
      )
    : won
      ? { win: true, ms: TP_FINISH_MS.win }
      : null;
  noticeTripeaks(state, view);
  const now = view?.fx?.now() ?? 0;
  const still = !view || reducedMotion();

  ctx.save();
  ctx.scale(k, k);
  drawBaize(ctx, SIGNED_W, h);
  // A loss dims slowly, while a shadow rolls down the table and leaves everything it has passed at its darkest.
  const quiet = end && !end.win ? Math.max(0, Math.min(1, (end.ms - 200) / 1700)) : 0;
  const edge = end && !end.win ? 80 + Math.max(0, end.ms - 450) * 0.36 : 0;
  const shadeAt = (y: number) =>
    quiet + (1 - quiet) * 0.5 * Math.max(0, Math.min(1, (edge - y) / 40)) * Math.min(1, quiet * 4);
  if (quiet > 0) {
    const roll = ctx.createLinearGradient(0, edge - 40, 0, edge);
    roll.addColorStop(0, `rgba(1,20,28,${0.52 * shadeAt(edge - 40)})`);
    roll.addColorStop(1, `rgba(1,20,28,${0.52 * quiet})`);
    ctx.fillStyle = roll;
    ctx.fillRect(0, 0, SIGNED_W, h);
  }
  if (end?.win) warm(ctx, h, beat(end.ms, 200, 900));
  mountains(ctx, state, t, end, view, now, still);

  const { stock, waste, slot } = t;
  /** A card is a peak card's size in the peaks and a pile card's on a pile, and grows between the two. */
  const last = t.rowY(3);
  const paint = (
    c: CanvasRenderingContext2D,
    card: number,
    x: number,
    y: number,
    w: number,
    _h: number,
    look: SignedCardLook,
  ) => {
    const g = Math.max(0, Math.min(1, (y - last) / (stock.y - last)));
    // A parked card standing out of its slot is a peak card's size.
    const cw = look.turn ? t.w : t.w + (stock.w - t.w) * g;
    drawSignedCard(c, card, x + (w - cw) / 2, y, cw, cw * 1.4 + 1, {
      ...look,
      index: g < 0.5 ? PEAK_INDEX : PILE_INDEX,
    });
  };
  const cards = new CardLayer<SignedCardLook>(ctx, view?.motion ?? null, paint);
  const dim = 0.7 * quiet;

  // The stock: its next card stands above the back that covers the rest; the last one lies alone.
  const left = state.stock.length - state.stockPos;
  if (left > 0) {
    const next = state.stock[state.stockPos]!;
    const drew = view ? stamp(view, "drew", state.stockPos, now) : 0;
    const up = still ? 1 : beat(now, drew, 260);
    // tripeaksRev 9: the two after it stand behind it, each showing its rank; all three move down a place as one is drawn.
    const seen = Math.min(summitSeen(state), left);
    const first = summitSeen(state) > 1 ? t.fan.first : t.peek;
    const place = (k: number) => (k < 0 ? 0 : first + k * t.fan.step);
    const from = (k: number) => (k === seen - 1 ? place(k - 1) : place(k + 1));
    const riseOf = (k: number) => (left > 1 ? from(k) + (place(k) - from(k)) * up : 0);
    const rise = riseOf(0);
    for (let k = seen - 1; k > 0; k--) drawSignedCard(ctx, state.stock[state.stockPos + k]!, stock.x, stock.y - riseOf(k), stock.w, stock.h, { index: PILE_INDEX, dim });
    const held = view?.pressed === TP_STOCK_PILE;
    const glow = held ? 1 : 0;
    if (left === 1) under(ctx, stock, 1, dim);
    drawSignedCard(ctx, next, stock.x, stock.y - rise, stock.w, stock.h, {
      index: PILE_INDEX,
      dim,
      glow,
    });
    // A drawn card slides off from where it stood.
    view?.motion?.seed(next, stock.x, stock.y - rise, false);
    if (left > 1) {
      under(ctx, stock, Math.min(2, left - 1), dim);
      drawSignedCard(ctx, -1, stock.x, stock.y, stock.w, stock.h, { dim, glow });
    }
  } else signedSlot(ctx, stock.x, stock.y, stock.w, stock.h);

  // The park, lit while it waits for a card or its card can be played.
  const drag = view?.drag && tpHolds(state, view.drag.index) ? view.drag : null;
  const parkBox = summitParkBox(state, t);
  const asking =
    Boolean(view?.parking) ||
    Boolean(drag && summitCanPark(state, drag.index) && summitOverPark(drag.x, drag.y, t));
  signedSlot(ctx, slot.x, slot.y, slot.w, slot.h, {
    lit: view?.pressed === TP_PARK_PILE && !state.parkUsed ? 1 : asking || parkBox.up ? 0.9 : 0,
    fine: true,
  });

  if (!state.parkUsed && (state.parked ?? -1) < 0) {
    // A pause mark identifies the one-use park until a card takes its place.
    ctx.save();
    ctx.fillStyle = asking ? "#FFD870" : "rgba(211,245,229,0.64)";
    for (const d of [-6, 6]) ctx.fillRect(slot.x + slot.w / 2 + d - 2.5, slot.y + slot.h / 2 - 10, 5, 20);
    ctx.restore();
  }

  // The waste, with the last card still under a new one as it lands.
  const d = view?.discard;
  if (d && d.top !== state.top) {
    d.under = d.top;
    d.top = state.top;
  }
  const kept = end && !end.win && !state.cleared.slice(0, 3).some(Boolean) ? quiet : 0;
  if (kept > 0 && state.clearedCount > 0)
    signedHalo(ctx, waste.x, waste.y, waste.w, waste.h, kept * 0.7, true);
  under(ctx, waste, 2, dim);
  if (d && d.under >= 0 && d.under !== state.top)
    drawSignedCard(ctx, d.under, waste.x, waste.y, waste.w, waste.h, { index: PILE_INDEX, dim });

  const nudge = view?.fx?.at<number>("nudge") ?? null;
  const help = tpGlows(state);
  for (let i = 0; i < TP_CARDS; i++) {
    if (state.cleared[i] || drag?.index === i) continue;
    const b = summitCardBox(i, t);
    const free = tpFree(state, i);
    const bare = view && free ? stamp(view, `bare${i}`, 1, now) : 0;
    const up = free && view?.pressed === i;
    // A refused card leans towards the waste and springs back.
    let nx = 0;
    let ny = 0;
    if (!still && nudge?.data === i) {
      const dx = waste.x - b.x;
      const dy = waste.y - b.y;
      const push = (Math.sin(Math.PI * nudge.k) * 2) / (Math.hypot(dx, dy) || 1);
      nx = dx * push;
      ny = dy * push;
    }
    const playable = help && state.ended === 0 && tpPlayable(state, i);
    const parkable = view?.parking && summitCanPark(state, i);
    cards.card(
      state.tab[i]!,
      state.tab[i]!,
      b.x + nx,
      b.y + ny,
      b.w,
      b.h,
      {
        shade: free ? (still ? 0 : (1 - beat(now, bare, 280)) ** 2) : 1,
        dim: 0.7 * shadeAt(b.y + b.h / 2),
        glow: up || parkable ? 1 : playable ? 0.55 : 0,
        lift: up ? 1 : 0,
      },
      nx !== 0 || ny !== 0,
    );
  }

  const age = state.tick - state.lastTick;
  const landed = state.ended === 0 && state.lastTick > 0 && age < 16 ? 1 - age / 16 : 0;
  cards.card(state.top, state.top, waste.x, waste.y, waste.w, waste.h, {
    glow: landed * landed * 0.96,
    dim: kept > 0 ? 0 : dim,
    mint: kept,
  });
  if ((state.parked ?? -1) >= 0 && drag?.index !== TP_PARK_PILE) {
    const card = state.tab[state.parked!]!;
    const held = view?.pressed === TP_PARK_PILE;
    cards.card(card, card, parkBox.x, parkBox.y, parkBox.w, parkBox.h, {
      dim,
      turn: parkBox.up ? 0.045 : 0,
      glow: held || parkBox.up ? 1 : 0,
      lift: held || parkBox.up ? 0.7 : 0,
    });
  }
  cards.flush();
  counts(ctx, state, view, t, quiet, still);

  if (drag) {
    const card = state.tab[drag.index === TP_PARK_PILE ? state.parked! : drag.index]!;
    const b = drag.index === TP_PARK_PILE ? parkBox : summitCardBox(drag.index, t);
    const lifted = new CardLayer<SignedCardLook>(ctx, view?.motion ?? null, paint);
    lifted.card(
      card,
      card,
      drag.x - drag.ox,
      drag.y - drag.oy - 4,
      b.w,
      b.h,
      { glow: 1, lift: 1 },
      true,
    );
  }
  ctx.restore();
}

/** When something first held a value this run, on the view's clock (0 when it already did as the table was first drawn). */
function stamp(view: TpView, key: string, value: number, now: number): number {
  const marks = (view.marks ??= new Map());
  const seen = marks.get(key);
  if (seen?.value === value) return seen.at;
  const at = view.drawn ? now : -1e9;
  marks.set(key, { value, at });
  return at;
}

/** The edges of the cards under a pile's top one. */
function under(ctx: CanvasRenderingContext2D, b: SignedBox, n: number, dim: number): void {
  signedCached(ctx, `under${n}`, b.x, b.y, b.w, b.h, 10, (c) => {
    for (let i = n; i > 0; i--) {
      c.beginPath();
      c.roundRect(0.5, i * 2 + 1, b.w - 1, b.h, b.w * 0.085);
      c.fillStyle = i % 2 ? "#FFFBF0" : "#E9DCC1";
      c.fill();
      c.strokeStyle = "rgba(60,48,26,0.62)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  });
  if (dim <= 0) return;
  ctx.fillStyle = `rgba(3,22,17,${dim})`;
  ctx.fillRect(b.x + 1, b.y + b.h, b.w - 2, n * 2.2);
}

/** The draws against par under the stock, the run beside the waste: bold white on the baize. */
function counts(
  ctx: CanvasRenderingContext2D,
  state: TpState,
  view: TpView | undefined,
  t: SummitTable,
  quiet: number,
  still: boolean,
): void {
  noteHud({ label: "CLEARED", value: `${state.clearedCount}/${TP_CARDS}` });
  noteHud({ label: "DRAWN", value: String(state.turns) });
  noteHud({ label: state.rev === TP_REV_PLAN ? "STOCK TARGET" : "STOCK PAR", value: String(state.stockPar) });
  if (!hudInWorld()) return;
  ctx.save();
  ctx.globalAlpha *= 1 - 0.55 * quiet;
  signedCount(
    ctx,
    `${state.turns} / ${state.stockPar}`,
    t.stock.x + t.stock.w / 2,
    t.stock.y + t.stock.h + 18.5,
    17,
    t.stock.w,
  );
  const from = t.waste.x + t.waste.w;
  const x = (from + t.slot.x) / 2;
  const y = t.waste.y + t.waste.h * 0.49;
  const bump = still ? null : view?.fx?.at("rung");
  const broke = still ? null : view?.fx?.at("crumble");
  const s = 1 + (bump ? 0.28 * Math.sin(Math.PI * bump.k) : 0);
  ctx.translate(x, y + (broke ? 5 * Math.sin(Math.PI * broke.k) : 0));
  ctx.scale(s, s);
  // The reveal draws the table smaller (no view): 17 stays 10 px there.
  signedCount(ctx, `Run ${state.run}`, 0, 0, view ? 15 : 17, t.slot.x - from - 6);
  // tripeaksRev 9: what this run's last card paid for its length, under the count.
  const pay = state.rev === TP_REV_PLAN ? summitRunPay(summitLevelOfState(state), state.run) : 0;
  if (pay > 0) signedCount(ctx, `+${pay}`, 0, view ? 19 : 21, view ? 15 : 17, t.slot.x - from - 6);
  ctx.restore();
}

/* ================================ The mountains ================================ */

/** A mountain's faces as signed: x in units from its top, y as a share of its height. */
const LEFT = [
  [0, 0],
  [-17, 0.188],
  [-23, 0.215],
  [-34, 0.43],
  [-41.5, 0.498],
  [-63.6, 1],
] as const;
const RIGHT = [
  [65.7, 1],
  [48, 0.612],
  [39.5, 0.565],
  [27.5, 0.281],
  [22.5, 0.262],
  [0, 0],
] as const;
const RIDGE = [
  [2, 1],
  [8.8, 0.762],
  [-5.3, 0.625],
  [3.9, 0.419],
  [-3.5, 0.281],
  [2.5, 0.137],
] as const;
const SNOW = [
  [0, 0],
  [-17, 0.188],
  [-23, 0.215],
  [-34, 0.43],
  [-21.5, 0.31],
  [-17.5, 0.299],
  [-15.6, 0.372],
  [-7, 0.205],
  [2.5, 0.137],
] as const;
const SLIVER = [
  [3.5, 0.17],
  [19.3, 0.337],
  [32.3, 0.612],
  [16, 0.45],
] as const;
const FLANK = [
  [-34, 0.43],
  [-28.5, 0.36],
  [-29, 0.49],
  [-56, 1],
  [-63.6, 1],
  [-41.5, 0.498],
] as const;

type Points = readonly (readonly [number, number])[];
function face(ctx: CanvasRenderingContext2D, tall: number, ...runs: Points[]): void {
  ctx.beginPath();
  // A path's first lineTo starts it.
  for (const [x, y] of runs.flat()) ctx.lineTo(x, y * tall);
  ctx.closePath();
  ctx.fill();
}

/** One golden mountain, its top at (x, y), fading into the baize at its foot. */
function mountain(ctx: CanvasRenderingContext2D, x: number, y: number, tall: number): void {
  signedCached(ctx, "summit", x - 66, y, 132, tall, 2, (c) => {
    c.translate(66, 0);
    const down = (...stops: (readonly [number, string])[]) => {
      const g = c.createLinearGradient(0, 0, 0, tall);
      for (const [at, colour] of stops) g.addColorStop(at, colour);
      return g;
    };
    c.fillStyle = down([0, "#B9A35C"], [0.2, "#76824F"], [0.5, "#48623F"], [1, "#2F5A40"]);
    face(c, tall, RIGHT, [...RIDGE].reverse());
    c.fillStyle = down([0, "#E9C06B"], [0.35, "#BC9A4C"], [0.6, "#9A934F"], [1, "#6F8A54"]);
    face(c, tall, LEFT, RIDGE);
    c.fillStyle = down([0, "#D5B866"], [0.45, "#C6A95B"], [0.7, "#A79C57"], [1, "#789055"]);
    face(c, tall, FLANK);
    c.fillStyle = "rgba(168,158,96,0.72)";
    face(c, tall, SLIVER);
    c.fillStyle = "rgba(206,170,98,0.75)";
    face(c, tall, [
      [2.5, 0.137],
      [-7, 0.205],
      [-13, 0.3],
      [-3.5, 0.281],
      [3.9, 0.21],
    ]);
    c.fillStyle = down([0, "#FFE9B6"], [0.16, "#FFF1CB"], [0.3, "#EBD57F"], [0.43, "#D9BE62"]);
    face(c, tall, SNOW);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = down(
      [0, "#000"],
      [0.5, "rgba(0,0,0,0.94)"],
      [0.8, "rgba(0,0,0,0.5)"],
      [1, "rgba(0,0,0,0)"],
    );
    c.fillRect(-70, -4, 140, tall + 8);
  });
}

function glowAt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,226,140,${0.95 * a})`);
  g.addColorStop(0.35, `rgba(224,186,92,${0.6 * a})`);
  g.addColorStop(1, "rgba(180,150,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A cleared peak's mountain grows behind the cards; at the end every one of them takes a star. */
function mountains(
  ctx: CanvasRenderingContext2D,
  state: TpState,
  t: SummitTable,
  end: SignedEnd | null,
  view: TpView | undefined,
  now: number,
  still: boolean,
): void {
  const foot = t.rowY(3) + t.tall;
  const top = t.rowY(0) + t.tall * 0.37;
  const ages = [0, 1, 2].map((p) =>
    state.cleared[p] && view && !still ? now - stamp(view, `peak${p}`, 1, now) : 1e9,
  );
  // The win's order: the peak cleared last, then the others from the right.
  const newest = Math.min(...ages);
  const last = newest < 1e8 ? ages.indexOf(newest) : 2;
  const order = [last, ...[2, 1, 0].filter((p) => p !== last)];
  for (let p = 0; p < 3; p++) {
    if (!state.cleared[p] && !end?.win) continue;
    const b = summitCardBox(p, t);
    const x = b.x + b.w / 2;
    const since = ages[p]!;
    // In the win a star climbs each peak from its foot, and the last one's mountain shows as its star passes.
    const climb = end?.win ? (end.ms - 390 - order.indexOf(p) * 170) / 470 : 1;
    const drawn = end?.win && p === last && since < 1e8;
    const up = drawn ? 1 : beat(since, 120, 820);
    const from = drawn ? top + (foot - top) * (1 - Math.max(0, Math.min(1, climb))) : 0;
    // Its top lights again as its star arrives (or, in a loss, once), and stays lit.
    const late = !end ? -1 : end.win ? (climb - 1) * 470 : end.ms - 450;
    const swell = end?.win
      ? pulse(late + 120, 1100)
      : late > 0 && late < 1400
        ? Math.sin((Math.PI * late) / 1400)
        : 0;
    ctx.save();
    // It rises out of its own foot.
    ctx.beginPath();
    ctx.rect(x - 70, climb >= 1 ? 0 : from, 140, foot);
    ctx.clip();
    mountain(ctx, x, top + (1 - up) * (foot - top), foot - top);
    ctx.restore();
    // The star: a burst as the peak stands, then again as the round ends; it stays lit from then on.
    const burst = Math.max(drawn ? 0 : pulse(since - 760, 620), swell);
    const kept = beat(late, -160, 420);
    glowAt(
      ctx,
      x,
      top,
      41 + 44 * burst + (end?.win && p === last ? 40 * kept : 0),
      Math.max(drawn && climb < 0.6 ? 0 : 0.5 * up, 0.72 * kept, burst),
    );
    signedStar(ctx, x, top, 8.5 * kept + 15 * burst, Math.max(kept, burst));
    if (climb > 0 && climb < 1) {
      const y = foot - 8 + (top - foot + 8) * climb;
      const a = Math.min(1, climb * 5);
      glowAt(ctx, x, y, 78, 0.85 * a);
      signedStar(ctx, x, y, 14, a);
    }
  }
}

const pulse = (ms: number, length: number): number =>
  ms <= 0 || ms >= length ? 0 : Math.sin(Math.PI * Math.sqrt(ms / length));

/** The win's warmer, brighter cloth. */
function warm(ctx: CanvasRenderingContext2D, h: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const g = ctx.createRadialGradient(SIGNED_W / 2, h * 0.42, 0, SIGNED_W / 2, h * 0.42, h * 0.5);
  g.addColorStop(0, `rgba(20,28,14,${a})`);
  g.addColorStop(1, "rgba(30,50,30,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIGNED_W, h);
  ctx.restore();
}
