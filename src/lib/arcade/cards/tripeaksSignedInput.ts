/**
 * Touches on Summit's signed table (tripeaksRev 8): the same inputs as the older table's, with the park slot as its own
 * button. Tap the slot, then an open card, or drag an open card onto it; tap or drag the parked card to play it.
 */
import {
  summitCanPark,
  TP_INPUT_PARK,
  TP_INPUT_TAP,
  TP_PARK_PILE,
  TP_STOCK_PILE,
  type TpState,
} from "./tripeaks";
import { tpCancelPointer, tpHolds, type TpView } from "./tripeaks.renderer";
import {
  summitCardBox,
  summitOverPark,
  summitOverWaste,
  summitParkBox,
  summitSignedHit,
  type SummitTable,
} from "./tripeaksSigned.renderer";

type Press = { k: number; a: number; b: number; c: number };

export function summitSignedPointer(
  state: TpState,
  view: TpView,
  table: SummitTable,
  kind: "down" | "move" | "up",
  x: number,
  y: number,
): Press | null {
  if (state.ended !== 0) {
    tpCancelPointer(view);
    return null;
  }
  const empty = (hit: number) => hit === TP_PARK_PILE && !state.parkUsed;
  if (kind === "down") {
    const hit = summitSignedHit(state, x, y, table);
    // A covered card, and a park already spent, take the touch and do nothing.
    if (hit !== TP_STOCK_PILE && !empty(hit) && !tpHolds(state, hit)) {
      tpCancelPointer(view);
      return null;
    }
    view.start = { x, y, hit, moved: false };
    view.pressed = hit;
    return null;
  }
  const s = view.start;
  if (!s) return null;
  if (s.hit !== TP_STOCK_PILE && !empty(s.hit) && !tpHolds(state, s.hit)) {
    tpCancelPointer(view);
    return null;
  }
  if (kind === "move") {
    if (!s.moved && Math.hypot(x - s.x, y - s.y) > 10 && s.hit !== TP_STOCK_PILE && !empty(s.hit)) {
      s.moved = true;
      const b = s.hit === TP_PARK_PILE ? summitParkBox(state, table) : summitCardBox(s.hit, table);
      view.drag = { index: s.hit, x, y, ox: s.x - b.x, oy: s.y - b.y };
    }
    if (view.drag) {
      view.drag.x = x;
      view.drag.y = y;
    }
    return null;
  }
  tpCancelPointer(view);
  if (empty(s.hit)) {
    // The slot asks for a card, or stops asking.
    if (summitSignedHit(state, x, y, table) === TP_PARK_PILE) view.parking = !view.parking;
    return null;
  }
  // The card tried: a refused one leans to the waste and back (display only).
  view.lastTry = s.hit;
  if (summitCanPark(state, s.hit) && (s.moved ? summitOverPark(x, y, table) : view.parking)) {
    view.parking = false;
    return { k: TP_INPUT_PARK, a: s.hit, b: 0, c: 0 };
  }
  // A tap plays (or turns the stock); a drag plays only when dropped on the waste.
  // So does one let go close to where it was picked up: a tap that slid (2 Jan 2027, the fault hunt).
  if (!s.moved || summitOverWaste(x, y, table) || Math.hypot(x - s.x, y - s.y) <= 20) return { k: TP_INPUT_TAP, a: s.hit, b: 0, c: 0 };
  return null;
}
