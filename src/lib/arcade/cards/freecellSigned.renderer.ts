/**
 * Free Cell as Joe signed it (24 Dec 2026, the looks batch; display only, the sim is freecell.ts): portrait, the whole
 * phone under the header is baize. One top row of slots with every card inside its slot, eight overlapping columns that
 * share one step, Undo and Reset at the foot with the moves against par between them. freecellRev 8 only: every older
 * stamp keeps freecell.renderer.ts's table.
 *
 * No words on the table: a lifted run lights the free cells it needs (the storage preview), a refused one lights them
 * coral as it slides back, and a dead end lights Undo and Reset.
 */
import type { CanvasSize } from "../engine";
import { arcadeFx, type ArcadeFxSpec } from "../arcadeFx.renderer";
import { reducedMotion } from "../art.renderer";
import { hudInWorld, noteHud } from "../hudPlacement";
import { confirmBoxes } from "./cardButtons.renderer";
import { cardOf, NO_CARD } from "./cards";
import { shakeX } from "./cardsFx.renderer";
import {
  FC_COLS,
  FC_INPUT_HINT,
  FC_INPUT_RESET,
  FC_INPUT_UNDO,
  FC_PILE_HOME,
  fcCardsOf,
  fcCellIndex,
  fcCellPile,
  fcHomeCount,
  fcNoMovesText,
  fcNoteText,
  fcRunStart,
  fcStorage,
  type FcState,
} from "./freecell";
import {
  columnBox,
  fcFlights,
  fcHintShown,
  NOTE_TICKS,
  noticeFreecell,
  type FcLayout,
  type FcView,
} from "./freecell.renderer";
import { CardLayer } from "./realArt.renderer";
import {
  beat,
  drawBaize,
  drawSignedCard,
  signedButton,
  signedConfirm,
  signedCount,
  signedEnd,
  signedHalo,
  signedSlot,
  signedView,
  SIGNED_W,
  TAP_FOOT,
  type SignedBox,
  type SignedCardLook,
  type SignedEnd,
} from "./signedDeck.renderer";

/** The finishes' lengths, ms (src/puzzles/freecell.tsx registers them). */
export const FC_FINISH_MS = { win: 3400, loss: 3000 } as const;

const CELL_Y = 21.5;
const COL_Y = 110;
const COL_W = 62;
const COL_H = 88;
const COL_PITCH = 46;
/** A column's step on a tall phone: every card shows its rank, suit and most of its face. */
const STEP_MAX = 78.6;
const INDEX = 0.262;
const BTN_H = 44;

/** The table for a canvas `h` units tall (`u`: units a CSS px, so a button is never under 44 px). */
export function fcSignedLayout(state: FcState, h: number, u: number): FcLayout {
  const cells = state.cells.length;
  // Four cells and four homes run edge to edge under the columns; Easy's fifth cell closes the row up, on the columns' edges.
  const wide = cells <= 4;
  // Its cards keep their size in real pixels on a narrower phone.
  const w = wide ? 44 * Math.min(u, 1.06) : 40.5;
  const pitch = wide ? Math.min(46 * u, (384 - w) / 7) : 386 / (cells + 4);
  const left = wide ? (SIGNED_W - 7 * pitch - w) / 2 : 3;
  const right = SIGNED_W - left;
  const btnTop = h - (TAP_FOOT + BTN_H) * u;
  const longest = Math.max(2, ...state.cols.map((c) => c.length));
  return {
    w: COL_W,
    h: COL_H,
    top: COL_Y,
    dealt: Math.ceil(fcCardsOf(state) / FC_COLS),
    row: {
      w,
      h: Math.round(w * 1.43),
      cellX: (i) => left + i * pitch,
      homeX: (s) => right - w - (3 - s) * pitch,
    },
    signed: {
      cellY: CELL_Y,
      colX: (c) => 3 + c * COL_PITCH,
      step: Math.min(STEP_MAX, (btnTop - 9 - COL_H - COL_Y) / (longest - 1)),
      bottom: btnTop - 4,
      worldW: SIGNED_W,
      tableH: h,
      unit: u,
    },
  };
}

interface FcSignedButton {
  kind: number;
  box: SignedBox;
  label: string;
}

/** Undo left, Reset right; Practice's Hint beside Undo (hints are Practice's alone). `count`: where the moves stand. */
export function fcSignedButtons(
  h: number,
  u: number,
  practice = false,
): { buttons: FcSignedButton[]; count: { x: number; w: number } } {
  const y = h - (TAP_FOOT + BTN_H) * u;
  const box = (x: number, w: number): SignedBox => ({ x, y, w, h: BTN_H * u });
  if (practice) {
    return {
      buttons: [
        { kind: FC_INPUT_UNDO, box: box(11, 86), label: "Undo" },
        { kind: FC_INPUT_HINT, box: box(103, 86), label: "Hint" },
        { kind: FC_INPUT_RESET, box: box(293, 86), label: "Reset" },
      ],
      count: { x: 241, w: 96 },
    };
  }
  return {
    buttons: [
      { kind: FC_INPUT_UNDO, box: box(11, 112), label: "Undo" },
      { kind: FC_INPUT_RESET, box: box(267, 112), label: "Reset" },
    ],
    count: { x: SIGNED_W / 2, w: 130 },
  };
}

/** The button under a point (its input kind), 0 for none: a few units of slop round each. */
export function fcSignedButtonHit(
  x: number,
  y: number,
  h: number,
  u: number,
  practice = false,
): number {
  for (const b of fcSignedButtons(h, u, practice).buttons) {
    if (
      x >= b.box.x - 4 &&
      x <= b.box.x + b.box.w + 4 &&
      y >= b.box.y - 6 &&
      y <= b.box.y + b.box.h + TAP_FOOT
    )
      return b.kind;
  }
  return 0;
}

/** A small shine where a card lands home. No words and no points over the table. */
export const FREECELL_SIGNED_FX: ArcadeFxSpec<FcState> = {
  game: "freecell",
  world: "cards",
  width: SIGNED_W,
  height: 792,
  shake: false,
  events: [
    {
      kind: "pop",
      count: (s) => fcHomeCount(s),
      at: () => ({ x: 286, y: CELL_Y + 31 }),
      label: () => null,
    },
  ],
};

export function drawFreecellSigned(
  ctx: CanvasRenderingContext2D,
  state: FcState,
  size: CanvasSize,
  view?: FcView,
): void {
  arcadeFx(ctx, FREECELL_SIGNED_FX, state, () => table(ctx, state, size, view), {
    width: size.width,
    height: (size.width * 792) / SIGNED_W,
  });
}

function table(
  ctx: CanvasRenderingContext2D,
  state: FcState,
  size: CanvasSize,
  view?: FcView,
): void {
  const { k, h, u } = signedView(size);
  const layout = fcSignedLayout(state, h, u);
  if (view) view.layout = layout;
  view?.motion?.fit(h);
  const { row } = layout;
  const { bottom } = layout.signed!;
  const all = fcCardsOf(state);
  const home = fcHomeCount(state);
  const topRank = all / 4;
  const end = view
    ? signedEnd(
        ctx,
        "freecell",
        state.ended !== 0,
        home === all,
        FC_FINISH_MS,
        state.finishTick || state.tick,
      )
    : null;

  ctx.save();
  ctx.scale(k, k);
  drawBaize(ctx, SIGNED_W, h);
  if (end) drawEndLight(ctx, end);
  noticeFreecell(state, view);

  /** A card is the top row's size on the top row, the columns' size in a column, and grows between the two. */
  const paint = (
    c: CanvasRenderingContext2D,
    card: number,
    x: number,
    y: number,
    w: number,
    _h: number,
    look: SignedCardLook,
  ) => {
    const t = Math.max(0, Math.min(1, (y - CELL_Y) / (COL_Y - CELL_Y)));
    const cw = row.w + (COL_W - row.w) * t;
    drawSignedCard(c, card, x + (w - cw) / 2, y, cw, row.h + (COL_H - row.h) * t, {
      ...look,
      index: INDEX,
    });
  };
  const cards = new CardLayer<SignedCardLook>(ctx, view?.motion ?? null, paint);

  const wobble = reducedMotion() ? null : view?.fx?.at<{ pile: number; index: number } | null>("wobble") ?? null;
  const wobbleX = (pile: number, index: number) =>
    wobble?.data && wobble.data.pile === pile && index >= wobble.data.index
      ? shakeX(wobble.k, 2)
      : 0;
  const dragging = view?.drag ?? null;
  const pressed = view?.pressed ?? null;
  const held = (pile: number, index: number) =>
    (pressed && pressed.pile === pile && index >= pressed.index) ||
    (dragging && dragging.pile === pile && index >= dragging.index);
  const fresh =
    state.lastTick > 0 && state.tick - state.lastTick < 18
      ? (1 - (state.tick - state.lastTick) / 18) ** 2
      : 0;

  // The storage preview: the free cells the held run needs, coral when there are not enough of them.
  const grip = state.ended === 0 ? pressed : null;
  const storage =
    grip && grip.pile < FC_COLS && grip.index >= fcRunStart(state.cols[grip.pile]!)
      ? fcStorage(state, state.cols[grip.pile]!.length - grip.index)
      : null;
  const noteAge = state.tick - (state.noteTick ?? 0);
  const refused =
    !storage && state.ended === 0 && fcNoteText(state) && noteAge >= 0 && noteAge < NOTE_TICKS
      ? Math.min(1, (NOTE_TICKS - noteAge) / 32)
      : 0;
  let lit = storage ? storage.need : refused ? state.cells.length : 0;
  const warn = refused > 0 || (!!storage && storage.need > storage.free);

  /** The finish: how far each face-down turn has gone, the homes' light. */
  const loss = end && !end.win ? end.ms * (all - home <= 4 ? 0.8 : 1) : -1;
  // The sweep climbs the table from the foot of the longest column, left to right, and takes the cells last.
  const rows = Math.max(1, ...state.cols.map((col) => col.length));
  const rowDelay = Math.min(200, 1000 / rows);
  const sweepAt = (c: number, i: number) => 100 + c * 83 + (rows - 1 - i) * rowDelay;
  const homeGold = end?.win ? beat(end.ms, 150, 350) : 0;
  const homeMint = loss >= 0 ? beat(loss, 250, 500) : 0;

  for (let i = 0; i < state.cells.length; i++) {
    const card = state.cells[i]!;
    const open = card === NO_CARD || dragging?.pile === fcCellPile(i);
    const on = lit > 0 && (open || refused > 0) ? refused || 1 : 0;
    if (on) lit--;
    signedSlot(ctx, row.cellX(i), CELL_Y, row.w, row.h, { lit: on, warn });
    if (open && !on) {
      const x = row.cellX(i) + row.w / 2;
      const y = CELL_Y + row.h / 2;
      ctx.save();
      // Recessed plus cut into the free cell, with a pale lower edge.
      ctx.fillStyle = "rgba(1,19,13,0.68)";
      ctx.fillRect(x - 7, y - 2.5, 14, 3);
      ctx.fillRect(x - 1.5, y - 8, 3, 14);
      ctx.fillStyle = "rgba(180,235,211,0.59)";
      ctx.fillRect(x - 7, y - 1.5, 14, 3);
      ctx.fillRect(x - 1.5, y - 7, 3, 14);
      ctx.restore();
    }
  }
  const { flights, homeShown } = fcFlights(state, layout);
  for (let s = 0; s < 4; s++) signedSlot(ctx, row.homeX(s), CELL_Y, row.w, row.h, { suit: s });
  for (let s = 0; s < 4; s++)
    if (homeShown[s]! > 0)
      signedHalo(ctx, row.homeX(s), CELL_Y, row.w, row.h, homeGold || homeMint * 0.7, homeMint > 0);
  for (let s = 0; s < 4; s++) {
    const top = homeShown[s]!;
    for (let r = 1; r <= top; r++) {
      const card = cardOf(s, r);
      const glow = r !== top ? 0 : homeGold || (state.lastTo === FC_PILE_HOME ? fresh * 0.6 : 0);
      cards.card(card, card, row.homeX(s), CELL_Y, row.w, row.h, {
        glow,
        flat: r < top,
        mint: r === top ? homeMint : 0,
      });
    }
  }
  const hint = fcHintShown(state, view);
  const hintGlow = (pile: number, index: number) =>
    hint && hint.move[0] === pile && index >= hint.move[1] ? hint.glow : 0;
  for (let i = 0; i < state.cells.length; i++) {
    const card = state.cells[i]!;
    const pile = fcCellPile(i);
    if (card === NO_CARD || dragging?.pile === pile) continue;
    const up = held(pile, 0);
    const wx = wobbleX(pile, 0);
    const turn = turned(loss, sweepAt(i, -1));
    if (turn.lift) {
      paint(ctx, card, row.cellX(i), CELL_Y - 2 * turn.lift, row.w, row.h, turn);
      continue;
    }
    cards.card(
      card,
      card,
      row.cellX(i) + wx,
      CELL_Y,
      row.w,
      row.h,
      {
        ...turn,
        lift: up ? 1 : 0,
        glow: up ? 1 : Math.max(hintGlow(pile, 0), state.lastTo === pile ? fresh * 0.6 : 0),
      },
      wx !== 0,
    );
  }

  for (let c = 0; c < FC_COLS; c++) {
    const col = state.cols[c]!;
    if (!col.length && !end?.win) {
      // As wide as a column shows, so empty neighbours never overlap.
      const slot = columnBox(layout, c, 0, 0);
      signedSlot(ctx, slot.x, slot.y, COL_PITCH - 2, slot.h, {
        lit: hint?.move[2] === c ? hint.glow : 0,
      });
    }
    for (let i = 0; i < col.length; i++) {
      if (dragging && dragging.pile === c && i >= dragging.index) break;
      const up = held(c, i);
      const glow = up
        ? 1
        : Math.max(
            hintGlow(c, i),
            hint?.move[2] === c && i === col.length - 1 ? hint.glow * 0.7 : 0,
            state.lastTo === c && i >= col.length - state.lastCount ? fresh * 0.6 : 0,
          );
      const wx = wobbleX(c, i);
      const box = columnBox(layout, c, i, col.length);
      // The sweep: each column from its foot up, left to right.
      const turn = turned(loss, sweepAt(c, i));
      // Mid-turn it is drawn here: the layer only turns a card face up.
      if (turn.lift) {
        paint(ctx, col[i]!, box.x, box.y - 2 * turn.lift, box.w, box.h, turn);
        continue;
      }
      cards.card(
        col[i]!,
        col[i]!,
        box.x + wx,
        box.y,
        box.w,
        box.h,
        { ...turn, glow, lift: up ? 1 : 0 },
        wx !== 0,
      );
    }
  }

  for (let f = flights.length - 1; f >= 0; f--) {
    const fly = flights[f]!;
    cards.card(fly.card, fly.card, fly.x, fly.y, row.w, row.h, { glow: 0.5, lift: 0.6 }, true);
  }
  cards.flush();
  if (hint && hint.move[2] >= FC_COLS) {
    const home = hint.move[2] === FC_PILE_HOME;
    const from =
      state.cols[hint.move[0]]?.[hint.move[1]] ??
      state.cells[fcCellIndex(hint.move[0], state.cells.length)] ??
      0;
    const x = home
      ? row.homeX(Math.floor(from / 13))
      : row.cellX(fcCellIndex(hint.move[2], state.cells.length));
    if (home || state.cells[fcCellIndex(hint.move[2], state.cells.length)] === NO_CARD)
      signedSlot(ctx, x, CELL_Y, row.w, row.h, {
        lit: hint.glow,
        suit: home && state.home[Math.floor(from / 13)] === 0 ? Math.floor(from / 13) : -1,
      });
  }
  if (end?.win) drawCascade(ctx, end.ms, layout, h, topRank);

  if (state.hist) foot(ctx, state, view, h, u, end);

  // The held run follows the finger over everything, its cards at the column's own step.
  if (dragging) {
    const run =
      dragging.pile < FC_COLS
        ? state.cols[dragging.pile]!.slice(dragging.index)
        : [state.cells[fcCellIndex(dragging.pile, state.cells.length)]!];
    const cell = dragging.pile >= FC_COLS;
    const step = Math.min(
      layout.signed!.step,
      run.length > 1 ? Math.max(24, (bottom - 120) / run.length) : STEP_MAX,
    );
    const lifted = new CardLayer<SignedCardLook>(ctx, view?.motion ?? null, paint);
    run.forEach((card, i) => {
      if (card === NO_CARD) return;
      lifted.card(
        card,
        card,
        dragging.x - dragging.ox,
        dragging.y - dragging.oy - 4 + i * step,
        cell ? row.w : COL_W,
        cell ? row.h : COL_H,
        { glow: 1, lift: 1 },
        true,
      );
    });
  }
  if (view?.confirm && state.ended === 0)
    signedConfirm(
      ctx,
      SIGNED_W,
      h,
      confirmBoxes(SIGNED_W, h),
      "Costs a move; your earlier moves still count.",
      view.confirmHeld ?? null,
    );
  ctx.restore();
}

/** Undo, Reset (and Practice's Hint), with the moves against par between them. */
function foot(
  ctx: CanvasRenderingContext2D,
  state: FcState,
  view: FcView | undefined,
  h: number,
  u: number,
  end: SignedEnd | null,
): void {
  noteHud({ label: "MOVES", value: String(state.moves) });
  noteHud({ label: "HOME", value: `${fcHomeCount(state)}/${fcCardsOf(state)}` });
  noteHud({ label: "PAR", value: String(state.par) });
  const { buttons, count } = fcSignedButtons(h, u, view?.practice);
  const stuck =
    view && !end && fcNoMovesText(state)
      ? reducedMotion()
        ? 0.9
        : 0.6 + 0.4 * Math.sin((state.tick / 60) * Math.PI * 1.4)
      : 0;
  for (const b of buttons) {
    const live =
      state.ended === 0 &&
      (b.kind === FC_INPUT_UNDO
        ? (state.hist?.length ?? 0) > 0
        : b.kind === FC_INPUT_RESET
          ? state.moves > 0
          : true);
    signedButton(ctx, b.box, b.label, {
      live,
      held: view?.button === b.kind,
      size: 16 * Math.min(u, 1.05),
      glow: live && b.kind !== FC_INPUT_HINT ? stuck : 0,
    });
  }
  if (hudInWorld())
    signedCount(
      ctx,
      `${state.moves} / ${state.par}`,
      count.x,
      buttons[0]!.box.y + buttons[0]!.box.h / 2,
      14,
      count.w,
    );
}

const faceUp: SignedCardLook = {};
const faceDown: SignedCardLook = { down: true, dim: 0.3 };

/** A card turning face down from `from` ms of the loss: its squeeze, its side and the quieter table it ends on. */
function turned(ms: number, from: number): SignedCardLook {
  if (ms <= from) return faceUp;
  if (ms >= from + 240) return faceDown;
  const t = (ms - from) / 240;
  return {
    down: t >= 0.5,
    flipW: Math.max(0.03, Math.abs(Math.cos(Math.PI * t))),
    lift: Math.sin(Math.PI * t),
    dim: Math.max(0, 0.6 * (t - 0.5)),
  };
}

/** The full home piles' light on the cloth for a win; a loss leaves the table's green as it was. */
function drawEndLight(ctx: CanvasRenderingContext2D, end: SignedEnd): void {
  if (!end.win) return;
  // The cloth keeps its own green: only the four home piles throw light on it. Screened, so it brightens instead of browning.
  const a = beat(end.ms, 200, 400);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  // As wide as the four piles and about half as tall, so it hugs the cards.
  ctx.translate(290, 62);
  ctx.scale(1, 0.55);
  const g = ctx.createRadialGradient(0, 0, 60, 0, 0, 132);
  g.addColorStop(0, `rgba(66,46,18,${a})`);
  g.addColorStop(0.5, `rgba(26,19,9,${a})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-132, -132, 264, 264);
  ctx.restore();
}

/** Each suit's fan, spade to club, on the 792-unit table: how far left and down its ace runs, and how far it turns. */
const FAN: readonly (readonly (readonly [number, number, number])[])[] = [
  [
    [150, 120, 0],
    [124, 164, 0.07],
    [100, 208, 0.1],
    [77, 251, 0.13],
    [60, 295, 0.1],
    [43, 339, 0.07],
    [32, 383, 0.02],
    [25, 426, -0.05],
    [23, 470, -0.11],
    [25, 515, -0.13],
  ],
  [
    [206, 120, 0.08],
    [184, 172, 0.12],
    [165, 224, 0.11],
    [149, 276, 0.07],
    [134, 327, 0.01],
    [119, 380, -0.03],
    [111, 433, -0.1],
    [105, 485, -0.13],
    [103, 536, -0.11],
    [105, 589, -0.1],
  ],
  [
    [260, 121, 0.09],
    [242, 170, 0.08],
    [228, 220, 0.02],
    [216, 269, -0.05],
    [205, 320, -0.1],
    [196, 369, -0.12],
    [191, 419, -0.14],
    [186, 469, -0.1],
    [185, 518, -0.05],
    [185, 568, 0.03],
  ],
  [
    [311, 121, 0.02],
    [302, 160, -0.03],
    [293, 200, -0.1],
    [285, 239, -0.11],
    [278, 279, -0.11],
    [274, 319, -0.11],
    [269, 360, -0.05],
    [265, 399, 0.04],
    [265, 439, 0.08],
    [266, 478, 0.13],
  ],
];

/** Every suit pours off its home pile, top card first, fans down the baize in a long arc, and fades from the top. */
function drawCascade(
  ctx: CanvasRenderingContext2D,
  ms: number,
  layout: FcLayout,
  h: number,
  top: number,
): void {
  const POUR = 350;
  const RUN = 950;
  const FADE = 1395;
  if (ms < POUR || ms > FADE + 800) return;
  const tall = Math.max(0.6, (h - 216) / 576);
  for (let j = 0; j < top; j++) {
    for (let s = 0; s < 4; s++) {
      const at = j / (top - 1);
      // The four suits fall as one stream, gathering speed: each card rides its head and stops at its own place.
      const run = Math.max(0, Math.min(1, (ms - POUR - j * 16 - s * 40) / RUN));
      if (run <= 0) continue;
      const u = Math.min(at, run ** 1.6) * 9;
      const a = FAN[s]![Math.floor(u)]!;
      const b = FAN[s]![Math.min(9, Math.floor(u) + 1)]!;
      const on = (n: 0 | 1 | 2) => a[n] + (b[n] - a[n]) * (u % 1);
      const going = Math.max(0, ms - FADE - at * 380);
      const alpha = (0.3 + 0.52 * at) * Math.min(1, run * 2.6) * Math.max(0, 1 - going / 420);
      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha *= alpha;
      const y = on(1) * tall + 40 * (1 - tall) + going * 0.16 - 13 * Math.sin(Math.PI * run);
      drawSignedCard(ctx, cardOf(s, top - j), on(0), y, COL_W, COL_H, {
        index: INDEX,
        turn: on(2),
      });
      ctx.restore();
    }
  }
}
