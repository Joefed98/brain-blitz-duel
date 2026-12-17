/** bun scripts/cards-drag-check.ts — exercise the same gesture handlers as the live stages. */
import assert from "node:assert/strict";
import { fcApply, FC_INPUT_MOVE, freecellGameAt } from "../src/lib/arcade/cards/freecell";
import { fcCancelPointer, fcCardBox, fcCardPointer, fcDropPile, fcHit, fcLayout, fcNewView } from "../src/lib/arcade/cards/freecell.renderer";
import { tpFree, tpPlayable, TP_INPUT_TAP, TP_STOCK_PILE, tripeaksGameAt } from "../src/lib/arcade/cards/tripeaks";
import {
  tpCancelPointer, tpCardBox, tpCardPointer, tpHit, tpNewView,
  TP_DISCARD_X, TP_PILE_Y, TP_STOCK_X,
} from "../src/lib/arcade/cards/tripeaks.renderer";

for (const rev of [5, 6]) for (const width of [390, 317]) {
  const state = tripeaksGameAt(rev, "expert").init(0);
  const view = tpNewView();
  view.peakWidth = width === 390 ? 98 : 105;
  const discard = [TP_DISCARD_X + 50, TP_PILE_Y + 50] as const;
  const pointer = (kind: "down" | "move" | "up", x: number, y: number) => tpCardPointer(state, view, kind, x, y);
  const press = (index: number) => {
    const b = tpCardBox(index, view.peakWidth);
    assert.equal(tpHit(state, b.x + 8, b.y + 8, view.peakWidth), index);
    assert.equal(pointer("down", b.x + 8, b.y + 8), null);
  };
  for (let i = 0; i < 18; i++) {
    assert(!tpFree(state, i));
    for (const cancel of [false, true]) {
      press(i);
      assert.equal(view.pressed, -1);
      pointer("move", ...discard);
      assert.equal(view.drag, null);
      if (cancel) tpCancelPointer(view);
      assert.equal(pointer("up", ...discard), null);
    }
  }
  assert(tpPlayable(state, 18));
  press(18);
  pointer("move", ...discard);
  assert.equal(view.drag?.index, 18);
  tpCancelPointer(view);
  assert.equal(view.drag, null);
  assert.equal(view.pressed, -1);
  assert.equal(pointer("up", ...discard), null);
  press(18);
  pointer("move", ...discard);
  assert.deepEqual(pointer("up", ...discard), { k: TP_INPUT_TAP, a: 18, b: 0, c: 0 });
  pointer("down", TP_STOCK_X + 20, TP_PILE_Y + 20);
  assert.deepEqual(pointer("up", TP_STOCK_X + 20, TP_PILE_Y + 20), { k: TP_INPUT_TAP, a: TP_STOCK_PILE, b: 0, c: 0 });
  console.log("Summit", rev, width, "18 covered presses, drags, releases and cancellations blocked. Legal discard and stock accepted.");
}

for (const rev of [6, 7]) for (const width of [390, 317]) {
  // On Expert deal 1 the last card of column 7 can move to column 6.
  const state = freecellGameAt(rev, "expert").init(1);
  const view = fcNewView();
  const layout = view.layout = fcLayout(state, width);
  const pointer = (kind: "down" | "move" | "up", x: number, y: number) => fcCardPointer(state, view, kind, x, y, () => {});
  const b = fcCardBox(state, 6, 5, layout);
  const overlap = [b.x + 3, b.y + b.h - 10] as const;
  const begin = () => {
    pointer("down", b.x + 30, b.y + 10);
    pointer("move", ...overlap);
    assert.equal(view.drag?.index, 5);
  };
  assert.equal(fcDropPile(state, ...overlap, layout), 6);
  begin();
  assert.equal(fcDropPile(state, ...overlap, layout, view.drag), 5);
  fcCancelPointer(view);
  assert.equal(pointer("up", ...overlap), null);
  assert.equal(fcDropPile(state, ...overlap, layout, view.drag), 6);
  begin();
  const move = pointer("up", ...overlap);
  assert.deepEqual(move, { k: FC_INPUT_MOVE, a: 6, b: 5, c: 5 });
  assert(fcApply(state, move.a, move.b, move.c));
  // A lifted suffix must leave its prefix exactly where it was, even on a compressed column.
  const tall = { ...state, cols: state.cols.map((col, i) => i === 6 ? [...col, 8, 9, 10] : col) };
  const last = fcCardBox(tall, 6, 4, layout);
  const lifted = { pile: 6, index: 5 };
  assert.deepEqual(fcHit(tall, last.x + 3, last.y + last.h - 1, layout, lifted), { pile: 6, index: 4 });
  assert.equal(fcDropPile(tall, last.x + 3, last.y + last.h + 1, layout, lifted), 5);
  assert.equal(fcDropPile(state, b.x + 3, layout.top + 10, layout, { pile: 6, index: 0 }), 5);
  console.log("Free Cell", rev, width, "overlap 7 → 6 legal, cancel restores 7, compressed prefix and full lift agree with paint order.");
}
