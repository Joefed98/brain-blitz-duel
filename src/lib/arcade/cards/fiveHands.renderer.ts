/**
 * Five Hands draws five full-width rows while the player is placing cards. Each row is a single
 * target. During the bonus pick the cards line up with fhHitColumn and the tags move to the side.
 * The next card sits above a single overlapping line of discards. No column points until the pick.
 * The Cards & Board overhaul (15 Nov 2026, display only): real cards (realArt.renderer.ts); the POINTS chip shows the
 * score itself on fiveHandsRev 3 (hand points × 1.4, as the reveal scores it; it showed the raw hand points until
 * then); on the live stage your card slides from the next spot into its row and the turned card flips onto the
 * discards (CardMotion).
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { finishPlaqueAge } from "../finishPlaque.renderer";
import { reducedMotion } from "../art.renderer";
import { tableFinish, tableStats, tableSlot } from "./table.renderer";
import { CARD_FONT, drawChip, roundRect } from "./cards.renderer";
import { drawCardButton, inButton } from "./cardButtons.renderer";
import { CardLayer, CardMotion, drawTableFelt } from "./realArt.renderer";
import { drawOutline, drawStamp, easeOut, FxTimeline } from "./cardsFx.renderer";
import {
  fhScoreV3,
  fhScoreV4,
  FH_REV_128,
  FH_HANDS_V3,
  fhHintButtonOn, fhIdleHintOn, fhHintRow, fhHintsLeft, fhLevelRulesOf, fhLevelScore, fiveHandsGameAt, fhCoreFullFor, FH_ROWS, FH_SEEN, FH_SLOTS, FH_TURNS, fhPickedHand, fhPicking, fhTotalV3, fhDiscard, fhDiscardsShown, fhOpenRows, fhRowHand, fhTotals, fhYours, fiveHandsGameFor, type FhState,
} from "./fiveHands";
import { FH_REV_DRAFT, FH_SQUARES, fhGuideSquares, fhPair, fiveHandsDraftGame, isFhDraft } from "./fiveHandsDraft";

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
  /** fiveHandsRev 5: the pair's card in hand (−1 none) and the turn it was taken up on, the square under the finger, the hands table open. */
  held?: number;
  heldTurn?: number;
  square?: number;
  table?: boolean;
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
  if (isFhDraft(state)) return Math.min(200, fhTotalV3(state));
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

/** Placement uses the whole row. Only the bonus pick has individual column targets. */
const ROW_INSET = 2;
const ROW_CARD_W = 75;
const ROW_CARD_H = FH_CELL_H + GAP - 2;
const ROW_GAP = (FH_WORLD_W - 2 * ROW_INSET - FH_SLOTS * ROW_CARD_W) / (FH_SLOTS - 1);
function rowTag(ctx: CanvasRenderingContext2D, y: number, name: string, points: number): void {
  if (!points) return;
  const text = `${SHORT[name] ?? name.toUpperCase()} · +${points}`;
  ctx.save();
  ctx.font = `900 14px ${CARD_FONT}`;
  const w = Math.ceil(ctx.measureText(text).width) + 20;
  const gold = ctx.createLinearGradient(0, y - 10, 0, y + 10);
  gold.addColorStop(0, "#fff3c8");
  gold.addColorStop(1, "#f2c75c");
  roundRect(ctx, (FH_WORLD_W - w) / 2, y - 10, w, 20, 10);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.fillStyle = "#2a1608";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, FH_WORLD_W / 2, y);
  ctx.restore();
}

/** Compact name tag inside the row's existing tappable right edge. */
function badge(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, name: string, points: number): void {
  if (!points) return;
  const title = SHORT[name] ?? name.toUpperCase();
  const label = title === "THREE OF A KIND" ? "TRIPS" : title === "FOUR OF A KIND" ? "QUADS" : title;
  const lines = label === "STRAIGHT FLUSH" ? ["STRAIGHT", "FLUSH"] : [label];
  ctx.save();
  const cy = y + h / 2;
  const height = 29 + lines.length * 14;
  const gold = ctx.createLinearGradient(0, cy - height / 2, 0, cy + height / 2);
  gold.addColorStop(0, "#fff3c8");
  gold.addColorStop(1, "#f2c75c");
  roundRect(ctx, x, cy - height / 2, w, height, 12);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#2a1608";
  ctx.font = `800 14px ${CARD_FONT}`;
  lines.forEach((line, k) => ctx.fillText(line, x + w / 2, cy - height / 2 + 13 + k * 14, w - 4));
  ctx.font = `900 17px ${CARD_FONT}`;
  ctx.fillText(`+${points}`, x + w / 2, cy + height / 2 - 13);
  ctx.restore();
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
      at: (s) => (s.lastRow >= 0 ? { x: fhPicking(s) ? BADGE_X + BADGE_W / 2 : FH_WORLD_W / 2, y: fhSlotBox(s.lastRow, 0).y + FH_CELL_H / 2 } : null),
      label: (s) => (s.lastRow >= 0 ? fhRowHand(s.rows[s.lastRow]!, s.rev).name.toUpperCase() || null : null),
    },
    { kind: "final", count: (s) => (((s.rev ?? 1) >= 3 ? fhTotalV3(s) : fhTotals(s.rows, s.rev).total) >= fhCoreFullFor(s.rev) ? 1 : 0), label: (s) => ((s.rev ?? 1) >= 3 ? "200 POINTS!" : "FULL POINTS!") },
  ],
  misses: [{ count: (s) => s.rejects }],
};

export function drawFiveHands(ctx: CanvasRenderingContext2D, state: FhState, size: CanvasSize, view?: FhView): void {
  arcadeFx(ctx, FIVEHANDS_FX, state, () => (isFhDraft(state) ? drawDraftWorld : drawFiveHandsWorld)(ctx, state, size, view), size);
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
  tableFinish(
    ctx,
    size.width,
    size.height,
    finishPlaqueAge(ctx, state.finishTick || state.tick, "fivehands"),
    {
      count: { value: fhPointsShown(state), after: " POINTS" },
      line: made === 1 ? "1 HAND MADE" : `${made} HANDS MADE`,
      chips: best.points > 0 ? [{ label: "Best hand", value: best.name.toUpperCase() }] : [],
    },
    reducedMotion(),
  );
}

function drawFiveHandsWorld(ctx: CanvasRenderingContext2D, state: FhState, size: CanvasSize, view?: FhView): void {
  const W = FH_WORLD_W;
  const H = FH_WORLD_H;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  drawTableFelt(ctx, W, H, H - 9);
  const cards = new CardLayer(ctx, view?.motion ?? null);

  const { made } = fhTotals(state.rows, state.rev);
  noticeFiveHands(state, view);
  const fx = view?.fx ?? null;
  // The shared score bug leaves the live score to this game's HUD.
  const count = fx?.at<[number, number]>("count");
  const points = count ? Math.round(count.data[0] + (count.data[1] - count.data[0]) * easeOut(count.k)) : fhPointsShown(state);
  ctx.save();
  ctx.translate(0, -4);
  const used = drawChip(ctx, 10, 9, "POINTS", String(points), { gold: true, brass: true });
  ctx.restore();
  ctx.save();
  ctx.translate(used + 10, 0);
  tableStats(ctx, W - used - 10, [["TURN", `${Math.min(FH_TURNS, state.turn + 1)}/${FH_TURNS}`], ["HANDS", `${made}/${FH_ROWS}`]]);

  ctx.restore();
  const running = state.ended === 0 && state.turn < FH_TURNS;
  const open = running ? fhOpenRows(state.rows) : [];
  const dragRow = view?.drag ? fhHitRow(view.drag.x, view.drag.y) : -1;
  const fresh = state.lastTick > 0 ? Math.max(0, 1 - (state.tick - state.lastTick) / 16) : 0;
  const hint = fhHintShown(state, view);
  const sweep = state.ended === 1 ? fx?.at("column") : null;
  const picking = fhPicking(state);
  const width = picking ? FH_CELL_W + GAP - 2 : ROW_CARD_W;
  const cardLeft = (k: number) => picking ? fhSlotBox(0, k).x - GAP / 2 + 1 : ROW_INSET + k * (width + ROW_GAP);
  const litRow = sweep ? Math.floor(sweep.k * FH_ROWS) : -1;
  for (let r = 0; r < FH_ROWS; r++) {
    const row = state.rows[r]!;
    const y = fhSlotBox(r, 0).y - GAP / 2 + 1;
    const isOpen = open.includes(r);
    for (let k = 0; k < FH_SLOTS; k++) {
      const x = cardLeft(k);
      const card = row[k];
      if (card === undefined) {
        tableSlot(ctx, x, y, width, ROW_CARD_H);
        if (state.ended === 2) {
          ctx.save();
          ctx.fillStyle = "rgba(255,60,80,0.10)";
          ctx.fill();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = "#ff909a";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
        // The open row's next slot: a faint gold outline, bright under the finger.
        if (isOpen && k === row.length) {
          const hot = view?.pressed === r || dragRow === r || (hint?.kind === "row" && hint.index === r && hint.glow > 0.4);
          roundRect(ctx, x, y, width, ROW_CARD_H, 6);
          ctx.strokeStyle = hot ? "rgba(255,214,110,0.95)" : "rgba(255,214,110,0.38)";
          ctx.lineWidth = hot ? 2.5 : 1.5;
          ctx.stroke();
        }
      } else {
        // The completed hands light in order before the column.
        const lift = sweep && litRow === r ? Math.sin(Math.PI * (sweep.k * FH_ROWS - r)) * 3 : 0;
        // Snap the grid to the active targets while keeping the final dealt card's flight.
        const newest = state.lastRow === r && k === row.length - 1;
        const snap = lift > 0 || (picking && !newest) || (state.pick ?? -1) >= 0;
        cards.card(card, card, x, y - lift, width, ROW_CARD_H, {
          dim: state.ended === 2 || (sweep && litRow !== r) ? 0.58 : 0,
          glow: litRow === r ? 1 : newest ? fresh : 0,
          lift: lift > 0 ? 0.8 : 0,
        }, snap);
      }
    }
    const hand = fhRowHand(row, state.rev);
    // A hand just made: its five cards flash left to right, then its name stamps onto the badge (stage 2).
    const made = fx?.at<{ row: number; big: boolean }>("hand");
    if (made && made.data.row === r) {
      for (let k = 0; k < row.length; k++) {
        const t = (made.k - k * 0.08) / 0.22;
        if (t > 0 && t < 1) {
          const x = cardLeft(k);
          drawOutline(ctx, x - 1, y - 1, width + 2, ROW_CARD_H + 2, Math.sin(Math.PI * t), 6);
        }
      }
    }
    const stamping = made && made.data.row === r && made.k < 0.5;
    if (picking) badge(ctx, BADGE_X, fhSlotBox(r, 0).y, BADGE_W, FH_CELL_H, hand.name, stamping ? 0 : hand.points);
    else if (!stamping) rowTag(ctx, y + ROW_CARD_H - 6, hand.name, hand.points);
    if (made && made.data.row === r && made.k >= 0.45) {
      const k2 = (made.k - 0.45) / 0.55;
      drawStamp(ctx, String(hand.points), picking ? BADGE_X + BADGE_W / 2 : W / 2, fhSlotBox(r, 0).y + FH_CELL_H / 2, k2 < 0.6 ? k2 : 0.6, made.data.big ? 30 : 24, "#FFE7A3", made.data.big ? 2.4 : 1.7);
    }
    // Rows already filled for this round: greyed out.
    if (running && !isOpen) {
      const top = fhSlotBox(r, 0).y;
      roundRect(ctx, ROW_INSET, top - 2, W - 2 * ROW_INSET, ROW_CARD_H, 8);
      ctx.fillStyle = "rgba(6,22,14,0.58)";
      ctx.fill();
    }
  }

  // This turn's card, large, with the deck count.
  const nx = W / 2 - FH_NEXT_W / 2;
  const deckLeft = 52 - Math.min(FH_SEEN, FH_ROWS + 2 * Math.min(FH_TURNS, state.turn + (running ? 1 : 0)));
  const picked = fhPickedHand(state);
  if (running) {
    tableSlot(ctx, nx - 8, FH_NEXT_Y - 8, FH_NEXT_W + 16, FH_NEXT_H + 16);
    cards.card(-100, -1, nx + 5, FH_NEXT_Y + 4, FH_NEXT_W, FH_NEXT_H, { down: true });
    const yours = fhYours(state.deck, state.turn);
    if (!view?.drag) cards.card(yours, yours, nx, FH_NEXT_Y, FH_NEXT_W, FH_NEXT_H, { glow: 0.6 });
    ctx.fillStyle = "#ffe7a6";
    ctx.font = `800 15px ${CARD_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(`DECK ${deckLeft}`, nx + FH_NEXT_W + 24, FH_NEXT_Y + 32);
  } else if (picking || picked.column >= 0) {
    // Rev 3's bonus column: the prompt while picking (no column's points shown), then the chosen column's hand.
    columnPanel(ctx, W, picking ? null : picked);
  } else if (state.ended === 2) {
    ctx.fillStyle = "#ffb4bf";
    ctx.textAlign = "center";
    ctx.font = `800 16px ${CARD_FONT}`;
    ctx.fillText("Time up", W / 2, FH_NEXT_Y + 34);
  } else {
    tableSlot(ctx, nx, FH_NEXT_Y, FH_NEXT_W, FH_NEXT_H);
    ctx.fillStyle = "#ffe7a6";
    ctx.font = `800 15px ${CARD_FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(`DECK ${deckLeft}`, nx + FH_NEXT_W + 24, FH_NEXT_Y + 32);
  }
  if (!sweep && (picking || picked.column >= 0)) columnFrames(ctx, picking ? -1 : picked.column, picking ? ((view?.pressedCol ?? -1) >= 0 ? view!.pressedCol! : hint?.kind === "column" ? hint.index : -1) : -1, state.tick);
  const rules = fhLevelRulesOf(state);
  if (rules) {
    // Easy: the next two of your cards, small, to the left of this turn's.
    if (running && rules.preview > 0) {
      ctx.fillStyle = "rgba(246,235,208,0.75)";
      ctx.font = `700 14px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("COMING UP", 24 + 50, FH_NEXT_Y + 10);
      for (let j = 1; j <= rules.preview; j++) {
        if (state.turn + j >= FH_TURNS) break;
        const c = fhYours(state.deck, state.turn + j);
        cards.card(c, c, 24 + (j - 1) * 52, FH_NEXT_Y + 24, 46, 68);
      }
    }
    const left = fhHintsLeft(state);
    if (fhHintButtonOn(state)) drawCardButton(ctx, FH_HINT_BOX, "hint", left === Infinity ? "Hint" : left > 0 ? `Hint (${left})` : "No hints", { wood: true, live: state.ended === 0 && left > 0, held: view?.hintHeld === true });
  }

  // The discards, taken by the opponents: oldest top left, each newer one over the last's right side.
  const shown = running ? fhDiscardsShown(state) : 0;
  ctx.fillStyle = "rgba(246,235,208,0.66)";
  ctx.font = `700 14px ${CARD_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (running) ctx.fillText(`Taken ${shown}`, DISCARD_X, FH_DISCARD_Y - 11);
  for (let i = 0; i < shown; i++) {
    const b = fhDiscardBox(i);
    const newest = running && i === shown - 1;
    const card = fhDiscard(state.deck, i);
    // The turned card starts face down at the deck's spot, so it slides down and flips onto the discards.
    if (newest) view?.motion?.seed(card, nx + 5, FH_NEXT_Y + 4, true);
    cards.card(card, card, b.x, b.y, FH_DISCARD_W, FH_DISCARD_H, { dim: newest ? 0 : 0.58, glow: newest ? 0.45 : 0 });
  }
  cards.flush();

  // The column's points fly to the points counter; at the finish the bonus counts into the score (stage 2).
  const flyPts = fx?.at<{ column: number; points: number }>("columnPoints");
  if (flyPts) {
    const from = { x: cardLeft(flyPts.data.column), y: fhSlotBox(2, 0).y };
    const e = easeOut(flyPts.k);
    drawStamp(ctx, `+${flyPts.data.points}`, from.x + width / 2 + (60 - from.x - width / 2) * e, from.y + (18 - from.y) * e, Math.min(0.6, flyPts.k), 22);
  }
  const sum = fx?.at<string>("sum");
  if (sum) drawStamp(ctx, sum.data, W / 2, FH_NEXT_Y + 104, sum.k, 20, "#FFE7A3", 1.3);

  if (view?.drag && running) {
    const yours = fhYours(state.deck, state.turn);
    new CardLayer(ctx, view.motion ?? null).card(yours, yours, view.drag.x - ROW_CARD_W / 2, view.drag.y - ROW_CARD_H / 2 - 4, ROW_CARD_W, ROW_CARD_H, { glow: 1, lift: 1 }, true);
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
    if ((state.rev ?? 1) >= 3) fx.start("sum", 1600, (state.rev ?? 1) >= FH_REV_128 ? `+${col.points}` : `+${col.points} × 1.4`, 600);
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
  const pulse = 0.7 + 0.3 * Math.abs(((tick % 60) / 30) - 1);
  const top = fhSlotBox(0, 0).y - 4;
  const h = fhSlotBox(FH_ROWS - 1, 0).y + FH_CELL_H + 4 - top;

  for (let k = 0; k < FH_SLOTS; k++) {
    if (chosen >= 0 && k !== chosen) continue;
    const x = chosen < 0 ? fhSlotBox(0, k).x - GAP / 2 : ROW_INSET + k * (ROW_CARD_W + ROW_GAP) - 1;
    const width = chosen < 0 ? FH_CELL_W + GAP : ROW_CARD_W + 2;
    roundRect(ctx, x, top, width, h, 9);
    const hot = k === pressed || k === chosen;
    ctx.fillStyle = hot ? "rgba(255,214,110,0.2)" : "rgba(255,214,110,0.07)";
    ctx.fill();
    ctx.strokeStyle = hot ? "rgba(255,222,130,1)" : `rgba(255,214,110,${pulse.toFixed(3)})`;
    ctx.save();
    ctx.shadowColor = "#ffcd5a";
    ctx.shadowBlur = hot ? 14 : 8;
    ctx.lineWidth = hot ? 3.5 : 2.5;
    ctx.stroke();
    ctx.restore();
    if (chosen < 0) {
      // The tag: a small gold pill straddling the frame's top edge.
      const cx = x + (FH_CELL_W + 6) / 2;
      roundRect(ctx, cx - 18, top + 2, 36, 18, 9);
      ctx.fillStyle = hot ? "#FFE7A3" : "rgba(233,196,106,0.95)";
      ctx.fill();
      ctx.fillStyle = "#241603";
      ctx.font = `800 14px ${CARD_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TAP", cx, top + 11);
    }
  }
}

/** Rev 3: the panel in the card's place: "PICK A COLUMN TO ADD", then the chosen column's hand and points. */
function columnPanel(ctx: CanvasRenderingContext2D, W: number, picked: { points: number; name: string; column: number } | null): void {
  const x = 12;
  const w = W - 24;
  const y = FH_NEXT_Y + 4;
  const h = 50;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = "rgba(8,16,10,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,214,110,0.75)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!picked) {
    ctx.fillStyle = "#FFE7A3";
    ctx.font = `800 17px ${CARD_FONT}`;
    ctx.fillText("PICK A COLUMN TO ADD", W / 2, y + h / 2 - 9);
    ctx.fillStyle = "rgba(246,235,208,0.75)";
    ctx.font = `700 14px ${CARD_FONT}`;
    ctx.fillText("Tap a column: its hand adds to your score", W / 2, y + h / 2 + 11);
    return;
  }
  ctx.fillStyle = "rgba(246,235,208,0.8)";
  ctx.font = `700 14px ${CARD_FONT}`;
  ctx.fillText(`COLUMN ${picked.column + 1}`, W / 2, y + 13);
  ctx.fillStyle = picked.points > 0 ? "#FFE7A3" : "rgba(246,235,208,0.7)";
  ctx.font = `800 19px ${CARD_FONT}`;
  ctx.fillText(picked.points > 0 ? `${SHORT[picked.name] ?? picked.name.toUpperCase()} +${picked.points}` : "NO HAND +0", W / 2, y + h / 2 + 10);
}

/* ================================ fiveHandsRev 5: the draft (22 Dec 2026) ================================ */

/** A square's box on the draft's grid. */
export function fhSquareBox(square: number): { x: number; y: number; w: number; h: number } {
  return { x: ROW_INSET + (square % FH_SLOTS) * (ROW_CARD_W + ROW_GAP), y: fhSlotBox(Math.floor(square / FH_SLOTS), 0).y - GAP / 2 + 1, w: ROW_CARD_W, h: ROW_CARD_H };
}

/** The square under a point, or -1. */
export function fhHitSquare(x: number, y: number): number {
  for (let sq = 0; sq < FH_SQUARES; sq++) {
    const b = fhSquareBox(sq);
    if (x >= b.x - 3 && x <= b.x + b.w + 3 && y >= b.y - 1 && y <= b.y + b.h + 1) return sq;
  }
  return -1;
}

const PAIR_X = [136, 220] as const;
/** The pair's card under a point (0 left, 1 right), or -1. */
export function fhHitPair(x: number, y: number): number {
  if (y < FH_NEXT_Y - 12 || y > FH_NEXT_Y + FH_NEXT_H + 12) return -1;
  return PAIR_X.findIndex((left) => x >= left - 5 && x <= left + FH_NEXT_W + 5);
}

/** The hands table's button: what each hand is worth, one tap away at every level. */
export const FH_TABLE_BOX = { x: 306, y: FH_NEXT_Y + 62, w: 100, h: 48 };
export const fhOnTableButton = (x: number, y: number): boolean => inButton(FH_TABLE_BOX, x, y);

/** The held card of the pair, or -1 (a card taken up on an earlier turn is let go). */
export function fhHeld(state: FhState, view?: FhView): number {
  return view && state.ended === 0 && state.turn < FH_TURNS && view.heldTurn === state.turn ? view.held ?? -1 : -1;
}

function drawDraftWorld(ctx: CanvasRenderingContext2D, state: FhState, size: CanvasSize, view?: FhView): void {
  const W = FH_WORLD_W;
  const H = FH_WORLD_H;
  ctx.save();
  ctx.scale(size.width / W, size.height / H);
  drawTableFelt(ctx, W, H, H - 9);
  const cards = new CardLayer(ctx, view?.motion ?? null);
  noticeFiveHands(state, view);
  const fx = view?.fx ?? null;
  const count = fx?.at<[number, number]>("count");
  const points = count ? Math.round(count.data[0] + (count.data[1] - count.data[0]) * easeOut(count.k)) : fhPointsShown(state);
  ctx.save();
  ctx.translate(0, -4);
  const used = drawChip(ctx, 10, 9, "POINTS", String(points), { gold: true, brass: true });
  ctx.restore();
  const made = state.rows.filter((r) => r.length === FH_SLOTS && fhRowHand(r, state.rev).points > 0).length;
  ctx.save();
  ctx.translate(used + 10, 0);
  tableStats(ctx, W - used - 10, [["TURN", `${Math.min(FH_TURNS, state.turn + 1)}/${FH_TURNS}`], ["HANDS", `${made}/${FH_ROWS}`]]);
  ctx.restore();

  const grid = state.grid!;
  const running = state.ended === 0 && state.turn < FH_TURNS;
  const picking = fhPicking(state);
  const held = fhHeld(state, view);
  const aim = running && view && (view.square ?? -1) >= 0 && grid[view.square!]! < 0 ? view.square! : -1;
  const guide = held >= 0 ? fhGuideSquares(state, held) : [];
  const fresh = state.lastTick > 0 ? Math.max(0, 1 - (state.tick - state.lastTick) / 16) : 0;
  for (let sq = 0; sq < FH_SQUARES; sq++) {
    const b = fhSquareBox(sq);
    const card = grid[sq]!;
    const short = state.ended === 2 && state.rows[Math.floor(sq / FH_SLOTS)]!.length < FH_SLOTS;
    if (card < 0) {
      tableSlot(ctx, b.x, b.y, b.w, b.h);
      if (running && held >= 0) {
        const best = guide.includes(sq);
        roundRect(ctx, b.x, b.y, b.w, b.h, 6);
        ctx.strokeStyle = sq === aim ? "rgba(255,222,130,1)" : best ? "rgba(255,214,110,0.95)" : "rgba(255,214,110,0.38)";
        ctx.lineWidth = sq === aim ? 3.5 : best ? 2.5 : 1.5;
        ctx.stroke();
        if (best) {
          ctx.fillStyle = "rgba(255,214,110,0.14)";
          ctx.fill();
        }
      }
    } else {
      cards.card(card, card, b.x, b.y, b.w, b.h, { dim: short ? 0.58 : 0, glow: state.lastSquare === sq ? fresh : 0 });
    }
  }
  // Both lines the square under the finger belongs to: its row and its column.
  if (aim >= 0) {
    const row = fhSquareBox(aim - (aim % FH_SLOTS));
    const col = fhSquareBox(aim % FH_SLOTS);
    const foot = fhSquareBox(FH_SQUARES - 1);
    for (const [x, y, w, h] of [[row.x - 1, row.y - 1, W - 2 * ROW_INSET + 2, row.h + 2], [col.x - 1, col.y - 1, col.w + 2, foot.y + foot.h - col.y + 2]] as const) {
      roundRect(ctx, x, y, w, h, 8);
      ctx.fillStyle = "rgba(255,214,110,0.12)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,214,110,0.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const picked = fhPickedHand(state);
  const columns = picking || picked.column >= 0;
  if (columns) draftColumns(ctx, picking ? -1 : picked.column, view?.pressedCol ?? -1);
  for (let r = 0; r < FH_ROWS; r++) {
    if (state.rows[r]!.length < FH_SLOTS) continue;
    const hand = fhRowHand(state.rows[r]!, state.rev);
    rowTag(ctx, fhSquareBox(r * FH_SLOTS).y + ROW_CARD_H - 6, hand.name, hand.points);
  }
  if (columns) {
    columnPanel(ctx, W, picking ? null : picked);
  } else if (running) {
    const pair = fhPair(state.deck, state.turn)!;
    const next = fhPair(state.deck, state.turn + 1);
    ctx.fillStyle = "rgba(246,235,208,0.75)";
    ctx.font = `700 14px ${CARD_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(next ? "NEXT PAIR" : "LAST PAIR", 60, FH_NEXT_Y + 10);
    next?.forEach((c, i) => cards.card(c, c, 12 + i * 50, FH_NEXT_Y + 24, 46, 68));
    pair.forEach((c, i) => {
      if (view?.drag && held === i) return;
      const up = held === i;
      cards.card(c, c, PAIR_X[i]!, FH_NEXT_Y - (up ? 8 : 0), FH_NEXT_W, FH_NEXT_H, { glow: up ? 1 : held < 0 ? 0.4 : 0, dim: held >= 0 && !up ? 0.35 : 0, lift: up ? 1 : 0 });
    });
    ctx.fillStyle = "#ffe7a6";
    ctx.font = `800 15px ${CARD_FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(held < 0 ? "Take a card" : "Tap a square", FH_TABLE_BOX.x + FH_TABLE_BOX.w / 2, FH_NEXT_Y + 26, FH_TABLE_BOX.w);
  } else if (state.ended === 2) {
    ctx.fillStyle = "#ffb4bf";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 16px ${CARD_FONT}`;
    ctx.fillText("Time up", W / 2, FH_NEXT_Y + 34);
  }
  if (state.ended === 0) drawCardButton(ctx, FH_TABLE_BOX, "none", "Hands", { wood: true, live: true, held: view?.table === true });

  // The cards turned down, oldest on the left.
  const thrown = state.thrown!;
  ctx.fillStyle = "rgba(246,235,208,0.66)";
  ctx.font = `700 14px ${CARD_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`Discards ${thrown.length}`, DISCARD_X, FH_DISCARD_Y - 11);
  thrown.forEach((c, i) => {
    const b = fhDiscardBox(i);
    cards.card(c, c, b.x, b.y, FH_DISCARD_W, FH_DISCARD_H, { dim: i === thrown.length - 1 ? 0 : 0.4 });
  });
  cards.flush();

  if (view?.drag && held >= 0) {
    const c = fhPair(state.deck, state.turn)![held]!;
    new CardLayer(ctx, view.motion ?? null).card(c, c, view.drag.x - ROW_CARD_W / 2, view.drag.y - ROW_CARD_H / 2 - 4, ROW_CARD_W, ROW_CARD_H, { glow: 1, lift: 1 }, true);
  }
  const sum = fx?.at<string>("sum");
  if (sum) drawStamp(ctx, sum.data, W / 2, FH_NEXT_Y + 104, sum.k, 20, "#FFE7A3", 1.3);
  if (view?.table && state.ended === 0) handsTable(ctx, W);
  ctx.restore();
}

/** While naming the column every column is a framed target; afterwards the named one stays lit. */
function draftColumns(ctx: CanvasRenderingContext2D, chosen: number, pressed: number): void {
  const foot = fhSquareBox(FH_SQUARES - 1);
  for (let k = 0; k < FH_SLOTS; k++) {
    if (chosen >= 0 && k !== chosen) continue;
    const b = fhSquareBox(k);
    const hot = k === pressed || k === chosen;
    roundRect(ctx, b.x - 1, b.y - 1, b.w + 2, foot.y + foot.h - b.y + 2, 9);
    ctx.fillStyle = hot ? "rgba(255,214,110,0.2)" : "rgba(255,214,110,0.05)";
    ctx.fill();
    ctx.strokeStyle = hot ? "rgba(255,222,130,1)" : "rgba(255,214,110,0.8)";
    ctx.lineWidth = hot ? 3.5 : 2.5;
    ctx.stroke();
  }
}

/** The hands table over the grid: every hand, best first, and its points. */
function handsTable(ctx: CanvasRenderingContext2D, W: number): void {
  const x = 40;
  const y = 70;
  const w = W - 80;
  const lines = [...FH_HANDS_V3.map(([name, p]) => [name, p] as const), ["High card", 0] as const];
  const h = 74 + lines.length * 36;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = "rgba(8,16,10,0.95)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,214,110,0.75)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = "#FFE7A3";
  ctx.font = `800 17px ${CARD_FONT}`;
  ctx.fillText("WHAT EACH HAND IS WORTH", W / 2, y + 28);
  lines.forEach(([name, p], i) => {
    const at = y + 66 + i * 36;
    ctx.font = `700 17px ${CARD_FONT}`;
    ctx.fillStyle = "#F6EBD0";
    ctx.textAlign = "left";
    ctx.fillText(name, x + 24, at);
    ctx.fillStyle = "#FFE7A3";
    ctx.textAlign = "right";
    ctx.fillText(String(p), x + w - 24, at);
  });
}

/** The art game for a stage: the revision's sim with this draw (no stamp: fiveHandsRev 1). */
export function fiveHandsArtGame(view?: FhView, rev?: number | null, level?: string | null): ArcadeGame<FhState, ArcadeInputEvent | null> {
  if (rev === FH_REV_DRAFT) return { ...fiveHandsDraftGame(level), draw: (ctx, state, size) => drawFiveHands(ctx, state, size, view) };
  if (level) return { ...fiveHandsGameAt(rev, level), draw: (ctx, state, size) => drawFiveHands(ctx, state, size, view) };
  return { ...fiveHandsGameFor(rev), draw: (ctx, state, size) => drawFiveHands(ctx, state, size, view) };
}

export const fiveHandsArt = fiveHandsArtGame();
