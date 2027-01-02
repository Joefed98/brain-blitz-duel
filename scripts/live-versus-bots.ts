/** The live games for two on the shared screens (docs/live/versus/): each with its rules, its words, a scripted player and the gesture that player makes on a real screen. */
import type { StoredPuzzleType } from "../src/lib/duel/types";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { divideLiveGame } from "../src/lib/live/games/divide/game";
import { DIVIDE_LIVE_TUNING } from "../src/lib/live/games/divide/tuning";
import { circuitLiveGame } from "../src/lib/live/games/circuit/game";
import { CIRCUIT_LIVE_TUNING } from "../src/lib/live/games/circuit/tuning";
import { circuitLiveLayout } from "../src/lib/live/games/circuit/board.renderer";
import { CIRCUIT_EVEN, CIRCUIT_WEAK, CircuitLiveBot } from "./live-circuit-bot";
import { DIVIDE_EVEN, DivideLiveBot } from "./live-divide-bot";
import type { SimBot } from "./live-field-sim";

export type AnyBot = SimBot<{ tick: number }>;
export interface VersusKit {
  /** `<id>@<rev>`. */
  key: string;
  type: StoredPuzzleType;
  game: AnyFieldGame;
  /** What a lobby picks to be dealt it. */
  pick: string;
  /** The room's draw for the pictures, where one reads better than another. */
  seed?: number;
  /** A Joulz game: a lobby is only ever dealt it as its last round. */
  finale?: boolean;
  /** Points that are 200. */
  target: number;
  /** `strong`: one that nearly always beats the other. */
  bot(seat: 0 | 1, seed: number, strong?: boolean): AnyBot;
  /** In the page only: makes that input on the table, as a thumb would. `payload` is from this player's own view. */
  gesture(table: HTMLElement, k: number, payload: readonly number[], phone: AnyBot["phone"], seat: 0 | 1): void;
}

const pointer = (node: Element, type: string, x: number, y: number): void => void node.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "touch", isPrimary: true }));
const tap = (node: Element, x: number, y: number): void => void (pointer(node, "pointerdown", x, y), pointer(node, "pointerup", x, y));
const WAYS = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [0, 0]] as const;

export const VERSUS: readonly VersusKit[] = [
  {
    key: "dividelive@1", type: "divide", game: divideLiveGame as unknown as AnyFieldGame, pick: "retro", finale: true, target: DIVIDE_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new DivideLiveBot(seed, strong ? DIVIDE_EVEN : { reach: 3, hunt: 0, nerve: 2 }) as unknown as AnyBot,
    gesture(node, _k, [dir = 0]) {
      const box = node.getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2, box.top + box.height * 0.7];
      const [dx, dy] = WAYS[dir]!;
      pointer(node, "pointerdown", x, y);
      pointer(node, "pointermove", x + dx * 24, y + dy * 24);
      pointer(node, "pointerup", x + dx * 24, y + dy * 24);
    },
  },
  {
    key: "circuitlive@1", type: "circuit", game: circuitLiveGame as unknown as AnyFieldGame, pick: "retro", finale: true, target: CIRCUIT_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new CircuitLiveBot(seed, strong ? CIRCUIT_EVEN : CIRCUIT_WEAK) as unknown as AnyBot,
    gesture(node, _k, [tile = 0]) {
      const box = node.getBoundingClientRect();
      const L = circuitLiveLayout(box);
      tap(node, box.left + L.bx + ((tile % 7) + 0.5) * L.cw, box.top + L.by + (Math.floor(tile / 7) + 0.5) * L.ch);
    },
  },
];
export const versusKit = (key: string): VersusKit => VERSUS.find((g) => g.key === key)!;
