/**
 * All-Rounder's five gestures as five blind hands (allrounder-check): each does one event's gesture, at a human pace and without
 * looking, all the way through the meeting. None of them may do well in an event whose gesture is another.
 */
import { AR_DOWN, AR_EVENTS, AR_HAMMER, AR_HIGH, AR_HM_X, AR_HM_Y, AR_LONG, AR_MOVE, AR_SPRINT, AR_UP, AR_VAULT, type ArState } from "../src/lib/arcade/allrounder";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Player } from "./allrounder-players";

const at = (k: number, x: number, y: number) => ({ k, a: Math.round(x), b: Math.round(y) }) as ArcadeInputEvent;
/** Down for `on` ticks of every `every`, along a path. */
const loop = (every: number, on: number, path: (t: number) => readonly [number, number]): Player => (s: ArState) => {
  const t = s.tick % every;
  const [x, y] = path(t);
  if (t >= on) return s.d ? at(AR_UP, s.x, s.y) : null;
  return at(s.d ? AR_MOVE : AR_DOWN, x, y);
};
const TURN = Math.PI * 2;
/** By event id: a steady tap, a steady hold, a slide side to side and up, a circle let go now and then, a pull. */
export const GESTURES: readonly { name: string; ev: number; hand: Player }[] = [
  { name: "tapping", ev: AR_SPRINT, hand: loop(20, 4, () => [195, 540]) },
  { name: "holding", ev: AR_LONG, hand: loop(58, 40, () => [195, 540]) },
  { name: "sliding", ev: AR_HIGH, hand: loop(220, 216, (t) => [195 + 120 * Math.sin((t / 220) * TURN), 560 - (t / 216) * 300]) },
  { name: "circling", ev: AR_HAMMER, hand: loop(330, 300, (t) => [AR_HM_X + 92 * Math.cos((t / 44) * TURN), AR_HM_Y + 92 * Math.sin((t / 44) * TURN)]) },
  { name: "pulling", ev: AR_VAULT, hand: loop(130, 70, (t) => [195, 400 + Math.min(120, t * 9)]) },
];
if (GESTURES.length !== AR_EVENTS) throw new Error("a gesture an event");
