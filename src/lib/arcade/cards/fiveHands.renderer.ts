/**
 * Five Hands' art and layout (display only; the sim is fiveHands.ts). The world is 414 × 772: HUD chips across the
 * top, the five rows of five slots with a badge at the end of each (lit gold with the hand and its points once the row
 * makes one; rows already filled for the round greyed out), this turn's card large in the middle with the deck count,
 * and the discards along the bottom, overlapping side by side in two rows of ten, oldest on the left, each showing its
 * large index (the shared card renderer's small-card face). fhHitRow reads the layout. No instruction text, but for
 * fiveHandsRev 3's bonus column: once the rows are complete the five columns light up as tappable (fhHitColumn) over a
 * short prompt in the card's place, with no column's points shown; after the pick the chosen column stays lit and its
 * hand and points show there.
 * The Cards & Board overhaul (15 Nov 2026, display only): real cards (realArt.renderer.ts); the POINTS chip shows the
 * score itself on fiveHandsRev 3 (hand points × 1.4, as the reveal scores it; it showed the raw hand points until
 * then); on the live stage your card slides from the next spot into its row and the turned card flips onto the
 * discards (CardMotion).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { drawFinishPlaque, finishPlaqueAge } from "../finishPlaque.renderer";
import { reducedMotion } from "../art.renderer";
import { CARD_FONT, drawChip, drawSlot, roundRect } from "./cards.renderer";
import { drawCardButton, inButton } from "./cardButtons.renderer";
import { CardLayer, CardMotion, drawRealFelt } from "./realArt.renderer";
import { drawOutline, drawStamp, easeOut, FxTimeline } from "./cardsFx.renderer";
import {
  fhScoreV3,
  fhScoreV4,
  FH_REV_128,
  fhHintButtonOn, fhIdleHintOn, fhColumn, fhHintRow, fhHintsLeft, fhLevelRulesOf, fhLevelScore, fiveHandsGameAt, fhCoreFullFor, FH_ROWS, FH_SEEN, FH_SLOTS, FH_TURNS, fhPickedHand, fhPicking, fhTotalV3, fhDiscard, fhDiscardsShown, fhOpenRows, fhRowHand, fhTotals, fhYours, fiveHandsGameFor, type FhState,
} from "./fiveHands";

export const FH_WORLD_W = 414;
export const FH_WORLD_H = 772;
export const FH_BG = "#0E2A57";

export const FH_CELL_W = 58;
export const FH_CELL_H = 84;
const GAP = 6;
const ROW_X = 8;
export const FH_ROW_Y = 44;
const BADGE_X = ROW_X + FH_SLOTS * (FH_CELL_W + GAP) + 2;
const BADGE_W = FH_WORLD_W - BADGE_X - 8;
export const FH_NEXT_W = 74;
export const FH_NEXT_H = 108;
export const FH_NEXT_Y = 512;
/** The discards (3 Nov 2026: one compact row of up to twenty, each overlapping the last so its index shows; until then
 *  two rows of ten 44 × 62 cards, about 15 % of the screen). */
export const FH_DISCARD_W = 34;
export const FH_DISCARD_H = 50;
export const FH_DISCARD_Y = 678;
const DISCARD_X = 12;
const DISCARD_STEP = (FH_WORLD_W - 2 * DISCARD_X - FH_DISCARD_W) / (FH_TURNS - 1);

export function fhSlotBox(r: number, k: number): { x: number; y: number } {
  return { x: ROW_X + k * (FH_CELL_W + GAP), y: FH_ROW_Y + r * (FH_CELL_H + GAP) };
}

/** The row under a point (its slots and badge, with half the gap round each), or -1. */
export function fhHitRow(x: number, y: number): number {
  if (x < 0 || x > FH_WORLD_W) return -1;
  for (let r = 0; r < FH_ROWS; r++) {
    const top = fhSlotBox(r, 0).y;
    if (y >= top - GAP / 2 && y <= top + FH_CELL_H + GAP / 2) return r;
  }
  return -1;
}

/** The column under a point (its five slots down the rows, with half the gap round each), or -1 (rev 3's pick). */
export function fhHitColumn(x: number, y: number): number {
  const top = fhSlotBox(0, 0).y - GAP / 2;
  const bottom = fhSlotBox(FH_ROWS - 1, 0).y + FH_CELL_H + GAP / 2;
  if (y < top || y > bottom) return -1;
  for (let k = 0; k < FH_SLOTS; k++) {
    const left = fhSlotBox(0, k).x;
    if (x >= left - GAP / 2 && x <= left + FH_CELL_W + GAP / 2) return k;
  }
  return -1;
}

/** Whether a point is on this turn's card (a drag starts there). */
export function fhOnNext(x: number, y: number): boolean {
  const nx = FH_WORLD_W / 2 - FH_NEXT_W / 2;
  return x >= nx - 8 && x <= nx + FH_NEXT_W + 8 && y >= FH_NEXT_Y - 8 && y <= FH_NEXT_Y + FH_NEXT_H + 8;
}

/** Discard `i`'s place along the bottom row (oldest on the left). */
export function fhDiscardBox(i: number): { x: number; y: number } {
  return { x: DISCARD_X + i * DISCARD_STEP, y: FH_DISCARD_Y };
}

export interface FhView {
  pressed: number;
  drag: { x: number; y: number } | null;
  /** Rev 3's pick: the column under the finger (−1 none). */
  pressedCol?: number;
  /** The live stage's card motion; none on reveals and replays. */
  motion?: CardMotion;
  /** Stage 2's effects (the overhaul): the timeline and the state seen last frame. */
  fx?: FxTimeline;
  seen?: { made: number; pick: number; points: number; tick: number };
  /** The difficulty levels' Hint button held. */
  hintHeld?: boolean;
}

export function fhNewView(): FhView {
  return { pressed: -1, drag: null, pressedCol: -1, motion: new CardMotion(), fx: new FxTimeline() };
}

/**
 * The POINTS chip's figure: rev 3's score (hand points × 1.4, capped at 200), rev 4's (200 at 112 hand points; D6, 22 Nov
 * 2026, display only: the sim's own line), earlier revisions' hand points.
 */
export function fhPointsShown(state: FhState): number {
  if (state.lv) return fhLevelScore(state, fhTotalV3(state));
  if (state.rev === FH_REV_128) return fhScoreV4(fhTotalV3(state));
  return (state.rev ?? 1) >= 3 ? fhScoreV3(fhTotalV3(state)) : fhTotals(state.rows, state.rev).total;
}

/* ---- The difficulty levels: the Hint button, Easy's preview and column values, the hint's glow (display only) ---- */
export const FH_HINT_BOX = { x: FH_WORLD_W / 2 + FH_NEXT_W / 2 + 24, y: FH_NEXT_Y + 62, w: 110, h: 44 };
/** Whether a point is on the Hint button (level deals only). */
export function fhOnHint(state: Pick<FhState, "lv">, x: number, y: number): boolean {
  return fhHintButtonOn(state) && inButton(FH_HINT_BOX, x, y);
}
const HINT_TICKS = 150;
const IDLE_HINT_TICKS = 8 * 60;
/** The hint showing now (live stage only): after a hint for 2.5 s, or on Easy after 8 s without a move. */
export function fhHintShown(state: FhState, view?: FhView): { kind: "row" | "column"; index: number; glow: number } | null {
  if (!view || !state.lv || state.ended !== 0) return null;
  const asked = (state.hints ?? 0) > 0 ? state.tick - (state.hintTick ?? 0) : Infinity;
  const idle = fhIdleHintOn(state) && state.tick - Math.max(state.lastTick, state.hintTick ?? 0) >= IDLE_HINT_TICKS;
  if (!(asked < HINT_TICKS) && !idle) return null;
  const hint = fhHintRow(state);
  if (!hint) return null;
  const pulse = 0.55 + 0.35 * Math.sin((state.tick / 60) * Math.PI * 1.4);
  return { ...hint, glow: asked < HINT_TICKS ? Math.min(1, (HINT_TICKS - asked) / 30) * pulse : pulse };
}

const SHORT: Record<string, string> = {
  "Straight flush": "STRAIGHT FLUSH",
  "Four of a kind": "FOUR OF A KIND",
  "Full house": "FULL HOUSE",
  Flush: "FLUSH",
  Straight: "STRAIGHT",
  "Three of a kind": "THREE OF A KIND",
  "Two pair": "TWO PAIR",
  Pair: "PAIR",
};

/** The row's badge: dark with a faint "No hand", or gold with the hand's name over its points. */
function badge(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, name: string, points: number): void {
  const on = points > 0;
  roundRect(ctx, x, y, w, h, 9);
  if (on) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "#F7DD8E");
    g.addColorStop(1, "#C9973A");
    ctx.fillStyle = g;
  } else ctx.fillStyle = "rgba(3,8,22,0.5)";
  ctx.fill();
  ctx.strokeStyle = on ? "#FFE7A3" : "rgba(233,196,106,0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!on) {
    ctx.fillStyle = "rgba(233,220,190,0.34)";
    ctx.font = `700 11px ${CARD_FONT}`;
    ctx.fillText("No hand", x + w / 2, y + h / 2);
    return;
  }
  ctx.fillStyle = "#241603";
  ctx.font = `800 26px ${CARD_FONT}`;
  ctx.fillText(String(points), x + w / 2, y + h * 0.68);
  ctx.font = `800 10px ${CARD_FONT}`;
  const words = SHORT[name] ?? name.toUpperCase();
  const parts = words.split(" ");
  const lines = parts.length > 2 ? [parts.slice(0, 2).join(" "), parts.slice(2).join(" ")] : parts.length === 2 && words.length > 9 ? parts : [words];
  lines.forEach((line, k) => ctx.fillText(line, x + w / 2, y + 14 + k * 12));
}

/** The shared success layer: a pop naming the hand when a row first makes one, and the core filled (FH_CORE_FULL). */
export const FIVEHANDS_FX: ArcadeFxSpec<FhState> = {
  game: "fivehands",
  world: "cards",
  width: FH_WORLD_W,
  height: FH_WORLD_H,
  shake: false,
  events: [
    {
      kind: "pop",
      count: (s) => fhTotals(s.rows, s.rev).made,
      at: (s) => (s.lastRow >= 0 ? { x: BADGE_X + BADGE_W / 2, y: fhSlotBox(s.lastRow, 0).y + FH_CELL_H / 2 } : null),
      label: (s) => (s.lastRow >= 0 ? fhRowHand(s.rows[s.lastRow]!, s.rev).name.toUpperCase() || null : null),
    },
    { kind: "final", count: (s) => (((s.rev ?? 1) >= 3 ? fhTotalV3(s) : fhTotals(s.rows, s.rev).total) >= fhCoreFullFor(s.rev) ? 1 : 0), label: (s) => ((s.rev ?? 1) >= 3 ? "200 POINTS!" : "FULL POINTS!") },
  ],
  misses: [{ count: (s) => s.rejects }],
};

export function drawFiveHands(ctx: CanvasRenderingContext2D, state: FhState, size: CanvasSize, view?: FhView): void {
  arcadeFx(ctx, FIVEHANDS_FX, state, () => drawFiveHandsWorld(ctx, state, size, view), size);
  // The live stage's view alone: reveals, replays and stills draw the table without the plaque (stage 12 F6).
  if (view && fiveHandsShowsFinish(state)) drawFiveHandsFinish(ctx, state, size);
}

/** Stage 12 F6 (5 Dec 2026): a run the buzzer ends ends on the family plaque (a finished table keeps its count-up). */
export const fiveHandsShowsFinish = (state: FhState): boolean => state.ended === 2;

/** The plaque: the points counting up, a pip lighting for each hand made, the best hand under it (display only). */
function drawFiveHandsFinish(ctx: CanvasRenderingContext2D, state: FhState, size: CanvasSize): void {
  const hands = state.rows.map((row) => fhRowHand(row, state.rev));
  const best = hands.reduce((b, h) => (h.points > b.points ? h : b), { points: 0, name: "" });
  const made = hands.filter((h) => h.points > 0).length;
  drawFinishPlaque(
    ctx,
    size.width,
    size.height,
    finishPlaqueAge(ctx, state.finishTick || state.tick, "fivehands"),
    {
      count: { value: fhPointsShown(state), after: " POINTS" },
      line: made === 1 ? "1 HAND MADE" : `${made} HANDS MADE`,
      pips: hands.map((h) => h.points > 0),
      chips: best.points > 0 ? [{ label: "Best hand", value: best.name.toUpperCase() }] : [],
    },
    { still: reducedMotion(), cy: size.height * 0.42 },
  );
}

function drawFiveHandsWorld(ctx: CanvasRenderingContext2D, state: FhState, size: CanvasSize, view?: FhView): void {
  const W = FH_WORLD_W;
  const H = FH_WORLD_H;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  drawRealFelt(ctx, W, H);
  const cards = new CardLayer(ctx, view?.motion ?? null);

  const { made } = fhTotals(state.rows, state.rev);
  const total = (state.rev ?? 1) >= 3 ? fhTotalV3(state) : fhTotals(state.rows, state.rev).total;
  noticeFiveHands(state, view);
  const fx = view?.fx ?? null;
  // The POINTS chip counts up to a new score (a hand made, the column added).
  const count = fx?.at<[number, number]>("count");
  const shownPoints = count ? Math.round(count.data[0] + (count.data[1] - count.data[0]) * easeOut(count.k)) : fhPointsShown(state);
  drawChip(ctx, 10, 9, "POINTS", `${shownPoints}`, { gold: total >= fhCoreFullFor(state.rev) });
  drawChip(ctx, W / 2, 9, "TURN", `${Math.min(FH_TURNS, state.turn + (state.turn < FH_TURNS ? 1 : 0))}/${FH_TURNS}`, { align: "center" });
  drawChip(ctx, W - 10, 9, "HANDS", `${made}/${FH_ROWS}`, { align: "right", gold: made === FH_ROWS });

  const running = state.ended === 0 && state.turn < FH_TURNS;
  const open = running ? fhOpenRows(state.rows) : [];
  const dragRow = view?.drag ? fhHitRow(view.drag.x, view.drag.y) : -1;
  const fresh = state.lastTick > 0 ? Math.max(0, 1 - (state.tick - state.lastTick) / 16) : 0;
  const hint = fhHintShown(state, view);
  for (let r = 0; r < FH_ROWS; r++) {
    const row = state.rows[r]!;
    const isOpen = open.includes(r);
    for (let k = 0; k < FH_SLOTS; k++) {
      const b = fhSlotBox(r, k);
      const card = row[k];
      if (card === undefined) {
        drawSlot(ctx, b.x, b.y, FH_CELL_W, FH_CELL_H);
        // The open row's next slot: a faint gold outline, bright under the finger.
        if (isOpen && k === row.length) {
          const hot = view?.pressed === r || dragRow === r || (hint?.kind === "row" && hint.index === r && hint.glow > 0.4);
          roundRect(ctx, b.x, b.y, FH_CELL_W, FH_CELL_H, 6);
          ctx.strokeStyle = hot ? "rgba(255,214,110,0.95)" : "rgba(255,214,110,0.38)";
          ctx.lineWidth = hot ? 2.5 : 1.5;
          ctx.stroke();
        }
      } else {
        // The picked column's cards lift one after another (stage 2).
        const col = fx?.at<number>("column");
        const lift = col && col.data === k ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (col.k - r * 0.09) / 0.45)))) * 7 : 0;
        cards.card(card, card, b.x, b.y - lift, FH_CELL_W, FH_CELL_H, { glow: state.lastRow === r && k === row.length - 1 ? fresh : 0, lift: lift > 0 ? 0.8 : 0 }, lift > 0);
      }
    }
    const hand = fhRowHand(row, state.rev);
    // A hand just made: its five cards flash left to right, then its name stamps onto the badge (stage 2).
    const made = fx?.at<{ row: number; big: boolean }>("hand");
    if (made && made.data.row === r) {
      for (let k = 0; k < row.length; k++) {
        const t = (made.k - k * 0.08) / 0.22;
        if (t > 0 && t < 1) {
          const b = fhSlotBox(r, k);
          drawOutline(ctx, b.x - 1, b.y - 1, FH_CELL_W + 2, FH_CELL_H + 2, Math.sin(Math.PI * t), 6);
        }
      }
    }
    const stamping = made && made.data.row === r && made.k < 0.5;
    badge(ctx, BADGE_X, fhSlotBox(r, 0).y, BADGE_W, FH_CELL_H, stamping ? "" : hand.name, stamping ? 0 : hand.points);
    if (made && made.data.row === r && made.k >= 0.45) {
      const k2 = (made.k - 0.45) / 0.55;
      drawStamp(ctx, String(hand.points), BADGE_X + BADGE_W / 2, fhSlotBox(r, 0).y + FH_CELL_H / 2, k2 < 0.6 ? k2 : 0.6, made.data.big ? 30 : 24, "#FFE7A3", made.data.big ? 2.4 : 1.7);
    }
    // Rows already filled for this round: greyed out.
    if (running && !isOpen) {
      const top = fhSlotBox(r, 0).y;
      roundRect(ctx, ROW_X - 3, top - 2, BADGE_X - ROW_X - 2, FH_CELL_H + 4, 8);
      ctx.fillStyle = "rgba(8,12,24,0.66)";
      ctx.fill();
    }
  }

  // This turn's card, large, with the deck count.
  const nx = W / 2 - FH_NEXT_W / 2;
  const deckLeft = 52 - Math.min(FH_SEEN, FH_ROWS + 2 * Math.min(FH_TURNS, state.turn + (running ? 1 : 0)));
  const picking = fhPicking(state);
  const picked = fhPickedHand(state);
  if (running) {
    cards.card(-100, -1, nx + 5, FH_NEXT_Y + 4, FH_NEXT_W, FH_NEXT_H, { down: true });
    const yours = fhYours(state.deck, state.turn);
    if (!view?.drag) cards.card(yours, yours, nx, FH_NEXT_Y, FH_NEXT_W, FH_NEXT_H, { glow: 0.6 });
    drawChip(ctx, nx + FH_NEXT_W + 24, FH_NEXT_Y + FH_NEXT_H / 2 - 13, "DECK", `${deckLeft}`);
  } else if (picking || picked.column >= 0) {
    // Rev 3's bonus column: the prompt while picking (no column's points shown), then the chosen column's hand.
    columnPanel(ctx, W, picking ? null : picked);
  } else {
    drawSlot(ctx, nx, FH_NEXT_Y, FH_NEXT_W, FH_NEXT_H);
    drawChip(ctx, nx + FH_NEXT_W + 24, FH_NEXT_Y + FH_NEXT_H / 2 - 13, "DECK", `${deckLeft}`);
  }
  if (picking || picked.column >= 0) columnFrames(ctx, picking ? -1 : picked.column, picking ? ((view?.pressedCol ?? -1) >= 0 ? view!.pressedCol! : hint?.kind === "column" ? hint.index : -1) : -1, state.tick);
  const rules = fhLevelRulesOf(state);
  if (rules) {
    // Easy: the next two of your cards, small, to the left of this turn's.
    if (running && rules.preview > 0) {
      ctx.fillStyle = "rgba(246,235,208,0.75)";
      ctx.font = `700 12px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("COMING UP", 24 + 50, FH_NEXT_Y + 10);
      for (let j = 1; j <= rules.preview; j++) {
        if (state.turn + j >= FH_TURNS) break;
        const c = fhYours(state.deck, state.turn + j);
        cards.card(c, c, 24 + (j - 1) * 52, FH_NEXT_Y + 24, 46, 68);
      }
    }
    // Easy: each column's hand value while picking.
    if (picking && rules.columnValues) {
      ctx.font = `800 13px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let k = 0; k < FH_SLOTS; k++) {
        const b = fhSlotBox(FH_ROWS - 1, k);
        const v = fhRowHand(fhColumn(state.rows, k), state.rev).points;
        ctx.fillStyle = "rgba(6,10,24,0.85)";
        roundRect(ctx, b.x + 6, b.y + FH_CELL_H + 4, FH_CELL_W - 12, 20, 10);
        ctx.fill();
        ctx.fillStyle = "#FFE7A3";
        ctx.fillText(`+${v}`, b.x + FH_CELL_W / 2, b.y + FH_CELL_H + 14.5);
      }
    }
    const left = fhHintsLeft(state);
    if (fhHintButtonOn(state)) drawCardButton(ctx, FH_HINT_BOX, "hint", left === Infinity ? "Hint" : left > 0 ? `Hint (${left})` : "No hints", { live: state.ended === 0 && left > 0, held: view?.hintHeld === true });
  }

  // The discards, taken by the opponents: oldest top left, each newer one over the last's right side.
  const shown = fhDiscardsShown(state);
  ctx.fillStyle = "rgba(246,235,208,0.66)";
  ctx.font = `700 12px ${CARD_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`Taken ${shown}`, DISCARD_X, FH_DISCARD_Y - 11);
  for (let i = 0; i < shown; i++) {
    const b = fhDiscardBox(i);
    const newest = running && i === shown - 1;
    const card = fhDiscard(state.deck, i);
    // The turned card starts face down at the deck's spot, so it slides down and flips onto the discards.
    if (newest) view?.motion?.seed(card, nx + 5, FH_NEXT_Y + 4, true);
    cards.card(card, card, b.x, b.y, FH_DISCARD_W, FH_DISCARD_H, { glow: newest ? 0.45 : 0 });
  }
  cards.flush();

  // The column's points fly to the POINTS chip; at the finish the bonus counts into the score (stage 2).
  const flyPts = fx?.at<{ column: number; points: number }>("columnPoints");
  if (flyPts) {
    const from = fhSlotBox(2, flyPts.data.column);
    const e = easeOut(flyPts.k);
    drawStamp(ctx, `+${flyPts.data.points}`, from.x + FH_CELL_W / 2 + (40 - from.x - FH_CELL_W / 2) * e, from.y + (22 - from.y) * e, Math.min(0.6, flyPts.k), 22);
  }
  const sum = fx?.at<string>("sum");
  if (sum) drawStamp(ctx, sum.data, W / 2, FH_NEXT_Y - 14, sum.k, 20, "#FFE7A3", 1.3);

  if (view?.drag && running) {
    const yours = fhYours(state.deck, state.turn);
    new CardLayer(ctx, view.motion ?? null).card(yours, yours, view.drag.x - FH_CELL_W / 2, view.drag.y - FH_CELL_H / 2 - 4, FH_CELL_W, FH_CELL_H, { glow: 1, lift: 1 }, true);
  }
  ctx.restore();
}

/** Starts stage 2's effects from what changed since the last frame (display only; the live stage's view alone). */
function noticeFiveHands(state: FhState, view?: FhView): void {
  const fx = view?.fx;
  if (!view || !fx) return;
  const { made } = fhTotals(state.rows, state.rev);
  const points = fhPointsShown(state);
  const seen = view.seen;
  view.seen = { made, pick: state.pick ?? -1, points, tick: state.tick };
  if (!seen || state.tick < seen.tick) return;
  if (made > seen.made && state.lastRow >= 0) {
    const hand = fhRowHand(state.rows[state.lastRow]!, state.rev);
    fx.start("hand", 900, { row: state.lastRow, big: hand.points >= 30 });
  }
  const pick = state.pick ?? -1;
  if (pick >= 0 && seen.pick < 0) {
    const col = fhPickedHand(state);
    fx.start("column", 700, pick);
    fx.start("columnPoints", 650, { column: pick, points: col.points }, 450);
    // D6 (22 Nov 2026, display only): rev 4 scores the column's points on the 128 line, not × 1.4.
    if ((state.rev ?? 1) >= 3) fx.start("sum", 1600, state.rev === FH_REV_128 ? `+${col.points}` : `+${col.points} × 1.4`, 600);
  }
  // The chip counts from the old score to the new (slower after the pick, while its points fly over).
  if (points !== seen.points) fx.start("count", pick >= 0 && seen.pick < 0 ? 1500 : 450, [seen.points, points]);
}

/**
 * Rev 3: gold frames round the columns. While picking, every column is outlined as a tappable target (a bright pulsing
 * frame, a soft gold wash and a "TAP" tag over its top; 3 Nov 2026, until then a faint pulse alone); after the pick the
 * chosen one alone stays lit.
 */
function columnFrames(ctx: CanvasRenderingContext2D, chosen: number, pressed: number, tick: number): void {
  const top = fhSlotBox(0, 0).y - 4;
  const h = fhSlotBox(FH_ROWS - 1, 0).y + FH_CELL_H + 4 - top;
  const pulse = 0.7 + 0.3 * Math.abs(((tick % 60) / 30) - 1);
  for (let k = 0; k < FH_SLOTS; k++) {
    if (chosen >= 0 && k !== chosen) continue;
    const x = fhSlotBox(0, k).x - 3;
    roundRect(ctx, x, top, FH_CELL_W + 6, h, 9);
    const hot = k === pressed || k === chosen;
    ctx.fillStyle = hot ? "rgba(255,214,110,0.2)" : "rgba(255,214,110,0.07)";
    ctx.fill();
    ctx.strokeStyle = hot ? "rgba(255,222,130,1)" : `rgba(255,214,110,${pulse.toFixed(3)})`;
    ctx.lineWidth = hot ? 3.5 : 2.5;
    ctx.stroke();
    if (chosen < 0) {
      // The tag: a small gold pill straddling the frame's top edge.
      const cx = x + (FH_CELL_W + 6) / 2;
      roundRect(ctx, cx - 18, top - 9, 36, 18, 9);
      ctx.fillStyle = hot ? "#FFE7A3" : "rgba(233,196,106,0.95)";
      ctx.fill();
      ctx.fillStyle = "#241603";
      ctx.font = `800 11px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TAP", cx, top + 0.5);
    }
  }
}

/** Rev 3: the panel in the card's place: "PICK A COLUMN TO ADD", then the chosen column's hand and points. */
function columnPanel(ctx: CanvasRenderingContext2D, W: number, picked: { points: number; name: string; column: number } | null): void {
  const x = 40;
  const w = W - 80;
  const y = FH_NEXT_Y + 8;
  const h = FH_NEXT_H - 16;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = "rgba(3,8,22,0.62)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,214,110,0.75)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!picked) {
    ctx.fillStyle = "#FFE7A3";
    ctx.font = `800 20px ${CARD_FONT}`;
    ctx.fillText("PICK A COLUMN TO ADD", W / 2, y + h / 2 - 9);
    ctx.fillStyle = "rgba(246,235,208,0.75)";
    ctx.font = `700 13px ${CARD_FONT}`;
    ctx.fillText("Tap a column: its hand adds to your score", W / 2, y + h / 2 + 15);
    return;
  }
  ctx.fillStyle = "rgba(246,235,208,0.8)";
  ctx.font = `700 13px ${CARD_FONT}`;
  ctx.fillText(`COLUMN ${picked.column + 1}`, W / 2, y + 20);
  ctx.fillStyle = picked.points > 0 ? "#FFE7A3" : "rgba(246,235,208,0.7)";
  ctx.font = `800 24px ${CARD_FONT}`;
  ctx.fillText(picked.points > 0 ? `${SHORT[picked.name] ?? picked.name.toUpperCase()} +${picked.points}` : "NO HAND +0", W / 2, y + h / 2 + 10);
}

/** The art game for a stage: the revision's sim with this draw (no stamp: fiveHandsRev 1). */
export function fiveHandsArtGame(view?: FhView, rev?: number | null, level?: string | null): ArcadeGame<FhState, ArcadeInputEvent | null> {
  if (level) return { ...fiveHandsGameAt(rev, level), draw: (ctx, state, size) => drawFiveHands(ctx, state, size, view) };
  return { ...fiveHandsGameFor(rev), draw: (ctx, state, size) => drawFiveHands(ctx, state, size, view) };
}

export const fiveHandsArt = fiveHandsArtGame();
